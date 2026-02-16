import { NextRequest, NextResponse } from "next/server";
import { createServerClient } from "@/lib/supabase/server";
import { generateJSON } from "@/lib/ai/gemini";
import { buildOutlinePolishPrompt } from "@/lib/ai/prompts/wizard";
import { buildOutlineFromTemplate } from "@/lib/generation/outline-builder";
import { logger } from "@/lib/utils/logger";
import type { ChapterIntentCard } from "@/types/generation";

interface PolishedOutlineSection {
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

interface PolishResponse {
  title: string;
  outline: PolishedOutlineSection[];
  fact_assignments: Record<string, string[]>;
  chapter_intent_cards: ChapterIntentCard[];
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

    // Step 1: Build deterministic outline from template
    const deterministic = buildOutlineFromTemplate(
      doc_type,
      template_id ?? null,
      answers,
      global_prompt ?? ""
    );

    logger.info("Deterministic outline built", {
      title: deterministic.title,
      sectionCount: deterministic.sections.length,
      factCount: deterministic.facts.length,
    });

    // Step 2: Try to polish with AI (1 Gemini call)
    try {
      const prompt = buildOutlinePolishPrompt(
        doc_type,
        answers,
        deterministic.sections,
        deterministic.facts.map((f) => ({ key: f.key, value: f.value })),
        global_prompt
      );

      const { data: polished } = await generateJSON<PolishResponse>(prompt, {
        systemInstruction:
          "You are a document outline refiner. Polish the given outline by improving titles, purposes, and assigning facts to sections. Keep the same structure. Respond with valid, compact JSON.",
        temperature: 0.3,
        maxOutputTokens: 16384,
        usage: membership
          ? {
              org_id: membership.org_id,
              user_id: user.id,
              operation: "wizard_outline_polish",
            }
          : undefined,
      });

      // Convert fact_assignments keys from string to number
      const factAssignments: Record<number, string[]> = {};
      if (polished.fact_assignments) {
        for (const [key, val] of Object.entries(polished.fact_assignments)) {
          factAssignments[parseInt(key, 10)] = val;
        }
      }

      logger.info("Wizard outline polished with AI", {
        title: polished.title,
        sectionCount: polished.outline?.length ?? 0,
        chapterCardCount: polished.chapter_intent_cards?.length ?? 0,
      });

      return NextResponse.json({
        data: {
          title: polished.title || deterministic.title,
          outline: polished.outline || deterministic.sections,
          facts: deterministic.facts,
          factAssignments:
            Object.keys(factAssignments).length > 0
              ? factAssignments
              : deterministic.factAssignments,
          chapterIntentCards: polished.chapter_intent_cards ?? [],
        },
      });
    } catch (aiError) {
      // Step 3: Fallback to deterministic outline if AI fails
      logger.warn("AI polish failed, using deterministic outline", {
        error:
          aiError instanceof Error ? aiError.message : String(aiError),
      });

      // Generate basic chapter intent cards from depth-0 sections
      const chapterIntentCards: ChapterIntentCard[] = deterministic.sections
        .filter((s) => s.depth === 0)
        .map((s, i) => ({
          chapterId: `chapter-${i}`,
          title: s.title,
          purpose: s.contract.purpose,
          themes: s.contract.required_terms ?? [],
          keyPoints: [],
        }));

      return NextResponse.json({
        data: {
          title: deterministic.title,
          outline: deterministic.sections,
          facts: deterministic.facts,
          factAssignments: deterministic.factAssignments,
          chapterIntentCards,
        },
      });
    }
  } catch (err) {
    const errorMsg =
      err instanceof Error && err.message
        ? err.message
        : String(err) || "Internal server error";
    logger.error("Wizard outline error", {
      error: errorMsg,
      stack: err instanceof Error ? err.stack : undefined,
    });
    return NextResponse.json({ error: errorMsg }, { status: 500 });
  }
}
