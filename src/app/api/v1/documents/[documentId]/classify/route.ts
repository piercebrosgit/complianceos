import { NextRequest, NextResponse } from "next/server";
import { createServerClient } from "@/lib/supabase/server";
import { generateJSON } from "@/lib/ai/gemini";
import { DOCUMENT_CATEGORIES } from "@/types/folder";
import { unauthorized, notFound, serverError } from "@/lib/utils/api-errors";
import { getSectionVersionContent } from "@/lib/utils/dso-accessors";

interface ClassificationResult {
  doc_type: string;
  categories: string[];
  sub_category: string | null;
  sensitivity: string;
}

const VALID_DOC_TYPES = [
  "business_report",
  "prd",
  "book",
  "legal",
  "research",
  "custom",
];

const VALID_SENSITIVITIES = ["public", "internal", "confidential", "restricted"];

export async function POST(
  _request: NextRequest,
  { params }: { params: Promise<{ documentId: string }> }
) {
  const { documentId } = await params;
  const supabase = await createServerClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user)
    return unauthorized();

  // Get the user's Gemini API key
  const { data: settings } = await supabase
    .from("user_settings")
    .select("gemini_api_key_encrypted")
    .eq("user_id", user.id)
    .single();

  const apiKey = settings?.gemini_api_key_encrypted || undefined;

  // Fetch document and its sections content
  const { data: doc } = await supabase
    .from("documents")
    .select("id, title, doc_type")
    .eq("id", documentId)
    .single();

  if (!doc) {
    return notFound("Document");
  }

  const { data: sections } = await supabase
    .from("document_sections")
    .select(
      "title, section_versions!fk_active_version(content)"
    )
    .eq("document_id", documentId)
    .order("order_index", { ascending: true });

  // Build content preview (truncated for token efficiency)
  const contentParts: string[] = [];
  for (const section of sections ?? []) {
    const content = getSectionVersionContent(section.section_versions);
    contentParts.push(`## ${section.title}\n${content}`);
  }
  const fullContent = contentParts.join("\n\n").slice(0, 8000);

  const prompt = `Classify this document. Analyze the content and return a JSON object with:
- "doc_type": one of ${JSON.stringify(VALID_DOC_TYPES)}
- "categories": array of one or more from ${JSON.stringify([...DOCUMENT_CATEGORIES])}
- "sub_category": a specific sub-category string or null
- "sensitivity": one of ${JSON.stringify(VALID_SENSITIVITIES)}

Document title: "${doc.title}"
Current doc_type: "${doc.doc_type}"

Content:
${fullContent}`;

  try {
    const { data: classification } = await generateJSON<ClassificationResult>(
      prompt,
      {
        apiKey,
        temperature: 0.2,
        maxOutputTokens: 512,
      }
    );

    // Validate and sanitize the response
    const sanitized: ClassificationResult = {
      doc_type: VALID_DOC_TYPES.includes(classification.doc_type)
        ? classification.doc_type
        : doc.doc_type,
      categories: (classification.categories ?? []).filter((c: string) =>
        (DOCUMENT_CATEGORIES as readonly string[]).includes(c)
      ),
      sub_category: classification.sub_category ?? null,
      sensitivity: VALID_SENSITIVITIES.includes(classification.sensitivity)
        ? classification.sensitivity
        : "internal",
    };

    // Ensure at least one category
    if (sanitized.categories.length === 0) {
      sanitized.categories = ["general"];
    }

    return NextResponse.json({ data: sanitized });
  } catch (err) {
    return serverError(err, "Document classification failed");
  }
}
