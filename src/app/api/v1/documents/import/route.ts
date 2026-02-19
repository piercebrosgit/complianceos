import { NextRequest, NextResponse } from "next/server";
import { createServerClient } from "@/lib/supabase/server";
import { logger } from "@/lib/utils/logger";
import { markdownToHtml } from "@/lib/utils/markdown-to-html";
import { DOC_TYPES, type DocTypeId } from "@/lib/constants/doc-types";
import { unauthorized, badRequest, serverError } from "@/lib/utils/api-errors";
// eslint-disable-next-line @typescript-eslint/no-require-imports
const mammoth = require("mammoth") as {
  convertToMarkdown: (opts: { buffer: Buffer }) => Promise<{ value: string }>;
};

const ALLOWED_EXTENSIONS = [".md", ".txt", ".docx"];
const MAX_FILE_SIZE = 5 * 1024 * 1024; // 5 MB

interface ParsedSection {
  title: string;
  content: string;
  depth: number;
}

/**
 * Split markdown/text content into sections based on heading markers.
 * If no headings are found, wraps the entire content in a single section.
 */
function parseMarkdownSections(
  text: string,
  fallbackTitle: string
): ParsedSection[] {
  const headingRegex = /^(#{1,6})\s+(.+)$/gm;
  const matches: { index: number; depth: number; title: string }[] = [];

  let match: RegExpExecArray | null;
  while ((match = headingRegex.exec(text)) !== null) {
    matches.push({
      index: match.index,
      depth: match[1].length - 1, // # = 0, ## = 1, etc.
      title: match[2].trim(),
    });
  }

  if (matches.length === 0) {
    return [{ title: fallbackTitle, content: text.trim(), depth: 0 }];
  }

  const sections: ParsedSection[] = [];

  // Content before the first heading (if any)
  const preContent = text.slice(0, matches[0].index).trim();
  if (preContent) {
    sections.push({ title: fallbackTitle, content: preContent, depth: 0 });
  }

  for (let i = 0; i < matches.length; i++) {
    const heading = matches[i];
    const headingLineEnd = text.indexOf("\n", heading.index);
    const contentStart = headingLineEnd === -1 ? text.length : headingLineEnd + 1;
    const contentEnd =
      i + 1 < matches.length ? matches[i + 1].index : text.length;
    const content = text.slice(contentStart, contentEnd).trim();

    sections.push({
      title: heading.title,
      content,
      depth: heading.depth,
    });
  }

  return sections;
}

export async function POST(request: NextRequest) {
  const supabase = await createServerClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user)
    return unauthorized();

  // Parse multipart form data
  let formData: FormData;
  try {
    formData = await request.formData();
  } catch {
    return badRequest("Invalid form data");
  }

  const file = formData.get("file");
  if (!file || !(file instanceof File)) {
    return badRequest("No file provided");
  }

  // Validate extension
  const fileName = file.name;
  const ext = fileName.slice(fileName.lastIndexOf(".")).toLowerCase();
  if (!ALLOWED_EXTENSIONS.includes(ext)) {
    return badRequest(`Unsupported file type. Allowed: ${ALLOWED_EXTENSIONS.join(", ")}`);
  }

  // Validate size
  if (file.size > MAX_FILE_SIZE) {
    return badRequest("File too large. Maximum size is 5 MB.");
  }

  // Read file content - handle .docx via mammoth
  let text: string;
  if (ext === ".docx") {
    try {
      const arrayBuffer = await file.arrayBuffer();
      const result = await mammoth.convertToMarkdown({ buffer: Buffer.from(arrayBuffer) });
      text = result.value;
    } catch (docxErr) {
      logger.error("Import: DOCX conversion failed", {
        error: docxErr instanceof Error ? docxErr.message : "Unknown",
      });
      return badRequest("Failed to read .docx file. Please ensure it is a valid Word document.");
    }
  } else {
    text = await file.text();
  }

  if (!text.trim()) {
    return badRequest("File is empty");
  }

  // Get user's org
  const { data: membership } = await supabase
    .from("org_members")
    .select("org_id")
    .eq("user_id", user.id)
    .limit(1)
    .single();

  if (!membership) {
    return badRequest("No organization found");
  }

  const orgId = membership.org_id;
  const titleFromFile = fileName.replace(/\.[^.]+$/, "");

  // Validate doc_type from form data
  const rawDocType = formData.get("doc_type");
  const validDocTypeIds = new Set<string>(DOC_TYPES.map((dt) => dt.id));
  const docType: DocTypeId =
    typeof rawDocType === "string" && validDocTypeIds.has(rawDocType)
      ? (rawDocType as DocTypeId)
      : "general";

  // 1. Create the document
  const { data: doc, error: docError } = await supabase
    .from("documents")
    .insert({
      title: titleFromFile,
      doc_type: docType,
      org_id: orgId,
      created_by: user.id,
      status: "draft" as const,
      origin: "uploaded" as const,
    })
    .select()
    .single();

  if (docError || !doc) {
    return serverError(docError ?? new Error("Failed to create document"), "Import: failed to create document");
  }

  // 2. Parse sections
  const sections = parseMarkdownSections(text, titleFromFile);

  // 3. Create document_sections and section_versions
  for (let i = 0; i < sections.length; i++) {
    const section = sections[i];

    // Create document_section
    const { data: sectionRow, error: sectionError } = await supabase
      .from("document_sections")
      .insert({
        document_id: doc.id,
        org_id: orgId,
        title: section.title,
        depth: section.depth,
        order_index: i,
        contract: {},
        skeleton: {},
        runtime_status: "drafted" as const,
      })
      .select()
      .single();

    if (sectionError || !sectionRow) {
      logger.error("Import: failed to create section", {
        error: sectionError?.message,
        sectionIndex: i,
      });
      continue;
    }

    // Convert markdown content to HTML
    const contentHtml = await markdownToHtml(section.content);

    // Create section_version
    const { data: versionRow, error: versionError } = await supabase
      .from("section_versions")
      .insert({
        section_id: sectionRow.id,
        document_id: doc.id,
        org_id: orgId,
        content: section.content,
        content_html: contentHtml,
        edit_source: "import" as const,
        version_number: 1,
      })
      .select()
      .single();

    if (versionError || !versionRow) {
      logger.error("Import: failed to create version", {
        error: versionError?.message,
        sectionId: sectionRow.id,
      });
      continue;
    }

    // Point active_version_id at the created version
    await supabase
      .from("document_sections")
      .update({ active_version_id: versionRow.id })
      .eq("id", sectionRow.id);
  }

  logger.info("Import: document created", {
    docId: doc.id,
    title: titleFromFile,
    sectionCount: sections.length,
  });

  return NextResponse.json({ data: { id: doc.id, sectionCount: sections.length } }, { status: 201 });
}
