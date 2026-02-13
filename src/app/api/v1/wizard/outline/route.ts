import { NextRequest, NextResponse } from "next/server";
import { createServerClient } from "@/lib/supabase/server";
import { generateJSON } from "@/lib/ai/gemini";
import { buildOutlinePrompt } from "@/lib/ai/prompts/wizard";
import { DEFAULT_TEMPLATES } from "@/lib/constants/default-templates";
import { logger } from "@/lib/utils/logger";

interface OutlineSection {
  title: string;
  depth: number;
  order: number;
  contract: {
    purpose: string;
    required_terms?: string[];
    min_words?: number;
    max_words?: number;
  };
}

interface OutlineFact {
  key: string;
  value: string;
  data_type: string;
  confidence: number;
}

interface OutlineResponse {
  title: string;
  outline: OutlineSection[];
  facts: OutlineFact[];
}

interface OutlineRequest {
  doc_type: string;
  answers: Record<string, string | string[]>;
  template_id?: string | null;
  global_prompt?: string;
}

export async function POST(request: NextRequest) {
  try {
    const supabase = await createServerClient();
    const {
      data: { user },
    } = await supabase.auth.getUser();
    if (!user)
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

    // Get user's org for usage logging
    const { data: membership } = await supabase
      .from("org_members")
      .select("org_id")
      .eq("user_id", user.id)
      .limit(1)
      .single();

    const body: OutlineRequest = await request.json();
    const { doc_type, answers, template_id, global_prompt } = body;

    logger.info("Wizard outline request", {
      doc_type,
      answerCount: Object.keys(answers).length,
      template_id,
    });

    // Look up template sections if a template was selected
    let templateSections: OutlineSection[] | undefined;

    if (template_id) {
      // Check default templates first
      const defaultTemplate = DEFAULT_TEMPLATES.find(
        (t) => t.id === template_id
      );
      if (defaultTemplate) {
        templateSections = defaultTemplate.sections.map((s) => ({
          title: s.title,
          depth: s.depth,
          order: s.order,
          contract: s.contract,
        }));
      } else {
        // Check database templates
        const { data: dbSections } = await supabase
          .from("template_sections")
          .select("title, depth, order_index, contract")
          .eq("template_id", template_id)
          .order("order_index", { ascending: true });

        if (dbSections && dbSections.length > 0) {
          templateSections = dbSections.map((s) => ({
            title: s.title,
            depth: s.depth,
            order: s.order_index,
            contract: (s.contract as OutlineSection["contract"]) ?? {
              purpose: "",
            },
          }));
        }
      }
    }

    const prompt = buildOutlinePrompt(
      doc_type,
      answers,
      templateSections,
      global_prompt
    );

    const { data } = await generateJSON<OutlineResponse>(prompt, {
      systemInstruction:
        "You are a document outline generator. Create detailed, well-structured document outlines based on gathered information. Always respond with valid JSON.",
      temperature: 0.4,
      maxOutputTokens: 4096,
      usage: membership
        ? {
            org_id: membership.org_id,
            user_id: user.id,
            operation: "wizard_outline",
          }
        : undefined,
    });

    logger.info("Wizard outline generated", {
      title: data.title,
      sectionCount: data.outline?.length ?? 0,
      factCount: data.facts?.length ?? 0,
    });

    return NextResponse.json({ data });
  } catch (err) {
    logger.error("Wizard outline error", {
      error: err instanceof Error ? err.message : String(err),
    });
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Internal server error" },
      { status: 500 }
    );
  }
}
