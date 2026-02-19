import { NextRequest, NextResponse } from "next/server";
import { createServerClient } from "@/lib/supabase/server";
import { logger } from "@/lib/utils/logger";
import { generateJSON } from "@/lib/ai/gemini";
import { markdownToHtml } from "@/lib/utils/markdown-to-html";
import { unauthorized, notFound, serverError } from "@/lib/utils/api-errors";

interface DetectedSection {
  title: string;
  depth: number;
  startLine: number;
}

const OUTLINE_PROMPT = `Analyze this document and identify its logical sections. For each section, provide:
- title: A concise heading for the section
- depth: Heading level (0 = top-level, 1 = sub-section, 2 = sub-sub-section, etc.)
- startLine: The 1-based line number where this section begins

Rules:
- Return a JSON array of objects with "title", "depth", and "startLine" fields.
- Identify 2-15 sections based on topic shifts, paragraph groupings, or logical boundaries.
- Do not modify the document text in any way.
- The first section should start at line 1.
- Each subsequent section starts where the previous one ends logically.

Document:
`;

export async function POST(
  request: NextRequest,
  { params }: { params: Promise<{ documentId: string }> }
) {
  try {
    const { documentId } = await params;
    const supabase = await createServerClient();
    const {
      data: { user },
    } = await supabase.auth.getUser();
    if (!user) {
      return unauthorized();
    }

    // Fetch the document to verify ownership
    const { data: doc, error: docError } = await supabase
      .from("documents")
      .select("id, org_id")
      .eq("id", documentId)
      .single();

    if (docError || !doc) {
      return notFound("Document");
    }

    // Fetch existing sections with their content
    const { data: existingSections, error: secError } = await supabase
      .from("document_sections")
      .select("id, title, order_index, active_version_id")
      .eq("document_id", documentId)
      .order("order_index");

    if (secError || !existingSections) {
      return serverError(secError ?? new Error("Failed to fetch sections"), "detect-outline: fetch sections");
    }

    // Only proceed if there's exactly 1 section (no heading structure)
    if (existingSections.length !== 1) {
      return NextResponse.json(
        { data: { skipped: true, message: "Document already has multiple sections" } },
        { status: 200 }
      );
    }

    const singleSection = existingSections[0];

    // Fetch the content of the single section
    const { data: version, error: verError } = await supabase
      .from("section_versions")
      .select("id, content, content_html")
      .eq("id", singleSection.active_version_id!)
      .single();

    if (verError || !version) {
      return serverError(verError ?? new Error("Failed to fetch section content"), "detect-outline: fetch version");
    }

    const fullText = version.content || "";
    if (!fullText.trim()) {
      return NextResponse.json(
        { data: { skipped: true, message: "Document has no text content" } },
        { status: 200 }
      );
    }

    // Call LLM to detect outline
    const prompt = OUTLINE_PROMPT + fullText;
    const { data: detected } = await generateJSON<DetectedSection[]>(prompt, {
      temperature: 0.2,
      maxOutputTokens: 4096,
    });

    if (!Array.isArray(detected) || detected.length < 2) {
      return NextResponse.json(
        { data: { skipped: true, message: "Could not detect meaningful sections" } },
        { status: 200 }
      );
    }

    // Sort by startLine
    detected.sort((a, b) => a.startLine - b.startLine);

    // Split the full text into lines for slicing
    const lines = fullText.split("\n");

    // Prepare section data and convert markdown to HTML in parallel
    const sectionDataPromises = detected.map(async (det, i) => {
      const startIdx = Math.max(0, det.startLine - 1);
      const endIdx =
        i + 1 < detected.length
          ? Math.max(0, detected[i + 1].startLine - 1)
          : lines.length;
      const sectionContent = lines.slice(startIdx, endIdx).join("\n").trim();
      const contentHtml = await markdownToHtml(sectionContent);
      return { det, index: i, sectionContent, contentHtml };
    });
    const sectionData = await Promise.all(sectionDataPromises);

    // Batch insert all sections
    const sectionInserts = sectionData.map((s) => ({
      document_id: documentId,
      org_id: doc.org_id,
      title: s.det.title,
      depth: s.det.depth,
      order_index: s.index,
      contract: {},
      skeleton: {},
      runtime_status: "drafted" as const,
    }));

    const { data: sectionRows, error: sectionError } = await supabase
      .from("document_sections")
      .insert(sectionInserts)
      .select();

    if (sectionError || !sectionRows || sectionRows.length === 0) {
      return serverError(sectionError ?? new Error("Failed to create sections"), "detect-outline: batch create sections");
    }

    // Batch insert all versions (matching by order_index)
    const versionInserts = sectionRows.map((row) => {
      const data = sectionData.find((s) => s.index === row.order_index)!;
      return {
        section_id: row.id,
        document_id: documentId,
        org_id: doc.org_id,
        content: data.sectionContent,
        content_html: data.contentHtml,
        edit_source: "import" as const,
        version_number: 1,
      };
    });

    const { data: versionRows, error: versionError } = await supabase
      .from("section_versions")
      .insert(versionInserts)
      .select();

    if (versionError || !versionRows) {
      logger.error("detect-outline: failed to batch create versions", {
        error: versionError?.message,
      });
    }

    // Batch update active_version_id for each section
    if (versionRows && versionRows.length > 0) {
      await Promise.all(
        versionRows.map((v) =>
          supabase
            .from("document_sections")
            .update({ active_version_id: v.id })
            .eq("id", v.section_id)
        )
      );
    }

    const newSections = sectionRows.map((row) => ({
      id: row.id,
      title: row.title,
      depth: row.depth,
      order_index: row.order_index,
    }));

    // Delete the old single catch-all section (and its version via cascade or manually)
    await supabase
      .from("section_versions")
      .delete()
      .eq("section_id", singleSection.id);
    await supabase
      .from("document_sections")
      .delete()
      .eq("id", singleSection.id);

    logger.info("detect-outline: created sections", {
      documentId,
      sectionCount: newSections.length,
    });

    return NextResponse.json({
      data: { sections: newSections },
    });
  } catch (err) {
    return serverError(err, "detect-outline: unexpected error");
  }
}
