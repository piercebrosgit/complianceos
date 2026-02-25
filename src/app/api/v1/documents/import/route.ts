import { NextRequest, NextResponse } from "next/server";
import { createServerClient } from "@/lib/supabase/server";
import { createAdminClient } from "@/lib/supabase/admin";
import { logger } from "@/lib/utils/logger";
import { debugLog } from "@/lib/utils/debug-logger";
import { unauthorized, badRequest, serverError } from "@/lib/utils/api-errors";

const SRC = 'api/documents/import';

const DEFAULT_ORG_ID = "00000000-0000-0000-0000-000000000001";
const DEFAULT_PROJECT_ID = "00000000-0000-0000-0000-000000000002";
// eslint-disable-next-line @typescript-eslint/no-require-imports
const mammoth = require("mammoth") as {
  convertToMarkdown: (opts: { buffer: Buffer }) => Promise<{ value: string }>;
};
// Import pdf-parse's lib directly to avoid the test-file-loading bug in index.js
// eslint-disable-next-line @typescript-eslint/no-require-imports
const pdfParse = require("pdf-parse/lib/pdf-parse.js") as (buffer: Buffer) => Promise<{ text: string; numpages: number; info: Record<string, string> }>;

const ALLOWED_EXTENSIONS = [".md", ".txt", ".docx", ".pdf"];
const MAX_FILE_SIZE = 20 * 1024 * 1024; // 20 MB (PDFs can be large)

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
  debugLog.info(SRC, 'POST — start (file import)');

  const supabase = await createServerClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) {
    debugLog.error(SRC, 'POST — unauthorized');
    return unauthorized();
  }
  debugLog.info(SRC, 'POST — authenticated', { userId: user.id });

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
  debugLog.info(SRC, 'File received', { fileName, ext, size: file.size });
  if (!ALLOWED_EXTENSIONS.includes(ext)) {
    return badRequest(`Unsupported file type. Allowed: ${ALLOWED_EXTENSIONS.join(", ")}`);
  }

  // Validate size
  if (file.size > MAX_FILE_SIZE) {
    return badRequest("File too large. Maximum size is 20 MB.");
  }

  // Read file content - handle .docx via mammoth, .pdf via pdf-parse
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
  } else if (ext === ".pdf") {
    try {
      const arrayBuffer = await file.arrayBuffer();
      const pdfResult = await pdfParse(Buffer.from(arrayBuffer));
      text = pdfResult.text;
      if (!text.trim()) {
        return badRequest("PDF appears to be image-based or empty. Only text-based PDFs are supported.");
      }
    } catch (pdfErr) {
      logger.error("Import: PDF extraction failed", {
        error: pdfErr instanceof Error ? pdfErr.message : "Unknown",
      });
      return badRequest("Failed to read PDF. Please ensure it is a valid, non-encrypted PDF document.");
    }
  } else {
    text = await file.text();
  }

  if (!text.trim()) {
    return badRequest("File is empty");
  }

  // Get user's org — use admin client to bypass RLS on views
  const admin = createAdminClient();
  const { data: membership } = await admin
    .from("organization_members" as any)
    .select("org_id")
    .eq("user_id", user.id)
    .limit(1)
    .single();

  const orgId = (membership as any)?.org_id || DEFAULT_ORG_ID;
  const titleFromFile = fileName.replace(/\.[^.]+$/, "");

  // 1. Create the document (use admin client to bypass RLS)
  // Uploaded documents are automatically set to 'live' status
  const insertData: Record<string, any> = {
    title: titleFromFile,
    org_id: orgId,
    project_id: DEFAULT_PROJECT_ID,
    created_by: user.id,
    doc_type: "document",
    status: "live",
    origin: "uploaded",
    version: 1,
  };

  let { data: doc, error: docError } = await (admin
    .from("documents") as any)
    .insert(insertData)
    .select()
    .single();

  // If insert fails because new columns don't exist yet, retry without them
  if (docError && docError.message?.includes("schema cache")) {
    logger.warn("Import: retrying without new columns", { error: docError.message });
    const { doc_type: _dt, status: _s, origin: _o, version: _v, ...fallbackData } = insertData;
    ({ data: doc, error: docError } = await (admin
      .from("documents") as any)
      .insert(fallbackData)
      .select()
      .single());
  }

  if (docError || !doc) {
    return serverError(docError ?? new Error("Failed to create document"), "Import: failed to create document");
  }

  // 2. Parse sections
  const sections = parseMarkdownSections(text, titleFromFile);

  // 3. Create document_sections and section_versions
  for (let i = 0; i < sections.length; i++) {
    const section = sections[i];

    // Create document_section
    const { data: sectionRow, error: sectionError } = await admin
      .from("document_sections")
      .insert({
        document_id: doc.id,
        org_id: orgId,
        project_id: DEFAULT_PROJECT_ID,
        title: section.title,
        depth: section.depth,
        order_index: i,
        contract: {},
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

    // Create section_version
    const { data: versionRow, error: versionError } = await (admin
      .from("section_versions") as any)
      .insert({
        section_id: sectionRow.id,
        org_id: orgId,
        project_id: DEFAULT_PROJECT_ID,
        content: section.content,
        edit_source: "manual",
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
    await admin
      .from("document_sections")
      .update({ active_version_id: versionRow.id })
      .eq("id", sectionRow.id);
  }

  debugLog.info(SRC, 'Document imported successfully', {
    docId: doc.id,
    title: titleFromFile,
    sectionCount: sections.length,
    ext,
    fileSize: file.size,
  });
  logger.info("Import: document created", {
    docId: doc.id,
    title: titleFromFile,
    sectionCount: sections.length,
  });

  return NextResponse.json({ data: { id: doc.id, sectionCount: sections.length } }, { status: 201 });
}
