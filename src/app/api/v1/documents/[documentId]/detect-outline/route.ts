import { NextRequest, NextResponse } from "next/server";
import { createServerClient } from "@/lib/supabase/server";
import { logger } from "@/lib/utils/logger";
import { generateJSON } from "@/lib/ai/gemini";
import { markdownToHtml } from "@/lib/utils/markdown-to-html";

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
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    // Fetch the document to verify ownership
    const { data: doc, error: docError } = await supabase
      .from("documents")
      .select("id, org_id")
      .eq("id", documentId)
      .single();

    if (docError || !doc) {
      return NextResponse.json({ error: "Document not found" }, { status: 404 });
    }

    // Fetch existing sections with their content
    const { data: existingSections, error: secError } = await supabase
      .from("document_sections")
      .select("id, title, order_index, active_version_id")
      .eq("document_id", documentId)
      .order("order_index");

    if (secError || !existingSections) {
      return NextResponse.json(
        { error: "Failed to fetch sections" },
        { status: 500 }
      );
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
      return NextResponse.json(
        { error: "Failed to fetch section content" },
        { status: 500 }
      );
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

    // Create new sections from detected outline
    const newSections: Array<{ id: string; title: string; depth: number; order_index: number }> = [];

    for (let i = 0; i < detected.length; i++) {
      const det = detected[i];
      const startIdx = Math.max(0, det.startLine - 1); // 1-based to 0-based
      const endIdx =
        i + 1 < detected.length
          ? Math.max(0, detected[i + 1].startLine - 1)
          : lines.length;
      const sectionContent = lines.slice(startIdx, endIdx).join("\n").trim();

      // Create document_section
      const { data: sectionRow, error: sectionError } = await supabase
        .from("document_sections")
        .insert({
          document_id: documentId,
          org_id: doc.org_id,
          title: det.title,
          depth: det.depth,
          order_index: i,
          contract: {},
          skeleton: {},
          runtime_status: "drafted" as const,
        })
        .select()
        .single();

      if (sectionError || !sectionRow) {
        logger.error("detect-outline: failed to create section", {
          error: sectionError?.message,
          index: i,
        });
        continue;
      }

      // Convert to HTML
      const contentHtml = await markdownToHtml(sectionContent);

      // Create section_version
      const { data: versionRow, error: versionError } = await supabase
        .from("section_versions")
        .insert({
          section_id: sectionRow.id,
          document_id: documentId,
          org_id: doc.org_id,
          content: sectionContent,
          content_html: contentHtml,
          edit_source: "import" as const,
          version_number: 1,
        })
        .select()
        .single();

      if (versionError || !versionRow) {
        logger.error("detect-outline: failed to create version", {
          error: versionError?.message,
          sectionId: sectionRow.id,
        });
        continue;
      }

      // Set active_version_id
      await supabase
        .from("document_sections")
        .update({ active_version_id: versionRow.id })
        .eq("id", sectionRow.id);

      newSections.push({
        id: sectionRow.id,
        title: det.title,
        depth: det.depth,
        order_index: i,
      });
    }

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
    logger.error("detect-outline: unexpected error", {
      error: err instanceof Error ? err.message : String(err),
    });
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Internal server error" },
      { status: 500 }
    );
  }
}
