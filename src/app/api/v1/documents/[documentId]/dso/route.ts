import { NextRequest, NextResponse } from "next/server";
import { createServerClient } from "@/lib/supabase/server";
import { unauthorized, notFound, serverError } from "@/lib/utils/api-errors";

/**
 * Pre-seeds the Document State Object with wizard data (fact assignments,
 * chapter intent cards) before generation begins.
 */
export async function POST(
  request: NextRequest,
  { params }: { params: Promise<{ documentId: string }> }
) {
  try {
    const supabase = await createServerClient();
    const {
      data: { user },
    } = await supabase.auth.getUser();
    if (!user)
      return unauthorized();

    const { documentId } = await params;
    const body = await request.json();
    const { fact_assignments, chapter_intent_cards } = body;

    // Verify document ownership
    const { data: doc } = await supabase
      .from("documents")
      .select("id, org_id")
      .eq("id", documentId)
      .single();

    if (!doc) {
      return notFound("Document");
    }

    // Upsert DSO with the wizard data
    await supabase.from("document_state_objects").upsert(
      {
        document_id: documentId,
        org_id: doc.org_id,
        fact_assignments: fact_assignments ?? {},
        chapter_intent_cards: chapter_intent_cards ?? [],
        // Initialize other fields with defaults
        glossary: {},
        entities: {},
        cross_references: {},
        style_profile: {},
        chapter_summaries: {},
        topics_covered: [],
        fact_usage: {},
      },
      { onConflict: "document_id" }
    );

    return NextResponse.json({ data: { success: true } });
  } catch (err) {
    return serverError(err, "POST dso failed");
  }
}
