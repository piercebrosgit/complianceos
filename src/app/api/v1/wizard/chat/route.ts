import { NextRequest, NextResponse } from "next/server";
import { createServerClient } from "@/lib/supabase/server";
import { generateJSON } from "@/lib/ai/gemini";
import { QUESTION_BANKS } from "@/lib/constants/question-banks";
import { buildWizardSystemPrompt } from "@/lib/ai/prompts/wizard";
import { logger } from "@/lib/utils/logger";

interface ChatMessage {
  role: "user" | "assistant";
  content: string;
}

interface WizardChatRequest {
  doc_type: string;
  messages: ChatMessage[];
  answered_questions: string[];
}

interface WizardChatResponse {
  ai_message: string;
  extracted_answers: Record<string, string | string[]>;
  next_question?: {
    id: string;
    type: "text" | "textarea" | "select" | "multiselect";
    options?: string[];
  };
  progress: {
    answered: string[];
    remaining: string[];
  };
  all_required_answered: boolean;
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

    const body: WizardChatRequest = await request.json();
    const { doc_type, messages, answered_questions } = body;

    logger.info("Wizard chat request", {
      doc_type,
      messageCount: messages.length,
      answeredCount: answered_questions.length,
    });

    const questions = QUESTION_BANKS[doc_type];
    if (!questions) {
      return NextResponse.json(
        { error: `Unknown document type: ${doc_type}` },
        { status: 400 }
      );
    }

    const systemPrompt = buildWizardSystemPrompt(doc_type, questions);

    // Build conversation history for Gemini
    const conversationText = messages
      .map((m) => `${m.role === "user" ? "User" : "Assistant"}: ${m.content}`)
      .join("\n\n");

    const alreadyAnswered =
      answered_questions.length > 0
        ? `\n\nQuestions already answered: ${answered_questions.join(", ")}`
        : "";

    const prompt = `${conversationText}${alreadyAnswered}\n\nRespond as the assistant with your next message.`;

    const { data } = await generateJSON<WizardChatResponse>(prompt, {
      systemInstruction: systemPrompt,
      temperature: 0.6,
      maxOutputTokens: 2048,
      usage: membership
        ? {
            org_id: membership.org_id,
            user_id: user.id,
            operation: "wizard_chat",
          }
        : undefined,
    });

    // Merge newly extracted answers with previously answered questions
    const allAnsweredIds = [
      ...new Set([
        ...answered_questions,
        ...(data.progress?.answered ?? []),
        ...Object.keys(data.extracted_answers ?? {}),
      ]),
    ];

    // Recalculate remaining
    const allQuestionIds = questions.map((q) => q.id);
    const remaining = allQuestionIds.filter(
      (id) => !allAnsweredIds.includes(id)
    );
    const requiredIds = questions.filter((q) => q.required).map((q) => q.id);
    const allRequiredAnswered = requiredIds.every((id) =>
      allAnsweredIds.includes(id)
    );

    const response: WizardChatResponse = {
      ai_message: data.ai_message,
      extracted_answers: data.extracted_answers ?? {},
      next_question: data.next_question,
      progress: {
        answered: allAnsweredIds,
        remaining,
      },
      all_required_answered: allRequiredAnswered,
    };

    logger.info("Wizard chat response", {
      answered: allAnsweredIds.length,
      remaining: remaining.length,
      allRequiredAnswered,
      nextQuestion: data.next_question?.id,
    });

    return NextResponse.json({ data: response });
  } catch (err) {
    logger.error("Wizard chat error", {
      error: err instanceof Error ? err.message : String(err),
    });
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Internal server error" },
      { status: 500 }
    );
  }
}
