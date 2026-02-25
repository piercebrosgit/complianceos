import { NextRequest, NextResponse } from 'next/server';
import { createServerClient } from '@/lib/supabase/server';
import { generateContent } from '@/lib/grc/ai/models';
import { unauthorized, badRequest, serverError } from '@/lib/utils/api-errors';

const ACTION_PROMPTS: Record<string, string> = {
  rewrite: 'Rewrite the following text to improve clarity and readability while preserving the original meaning. Return ONLY the rewritten text, nothing else.',
  expand: 'Expand the following text with more detail, examples, and explanation. Return ONLY the expanded text, nothing else.',
  shorten: 'Shorten the following text to be more concise while preserving the key points. Return ONLY the shortened text, nothing else.',
  fix_grammar: 'Fix any grammar, spelling, and punctuation errors in the following text. Return ONLY the corrected text, nothing else.',
  change_tone: 'Rewrite the following text in a more professional and formal tone. Return ONLY the rewritten text, nothing else.',
};

export async function POST(request: NextRequest) {
  try {
    const supabase = await createServerClient();
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) {
      return unauthorized();
    }

    const body = await request.json();
    const { action, selectedText, customInstruction, message, documentContext } = body;

    if (!action) {
      return badRequest('Action is required');
    }

    if (action === 'chat') {
      // Chat mode — user gives direction without selecting text
      if (!message || typeof message !== 'string' || !message.trim()) {
        return badRequest('Message is required for chat action');
      }

      const docCtx = documentContext
        ? `\n\nHere is the current document content for context:\n---\n${documentContext.slice(0, 8000)}\n---\n`
        : '';

      const prompt = `You are an AI writing assistant helping with a GRC (governance, risk, compliance) policy document. The user is asking for help with their document.${docCtx}

User's request: ${message}

Respond helpfully and concisely. If the user asks you to write or draft content, provide the content directly. If they ask a question, answer it. Keep your response focused and practical.`;

      const result = await generateContent('document_chat', prompt);
      return NextResponse.json({ data: { suggested: result } });
    }

    // Selection-based actions require selected text
    if (!selectedText) {
      return badRequest('Selected text is required');
    }

    let prompt: string;
    if (action === 'custom' && customInstruction) {
      prompt = `${customInstruction}\n\nText:\n${selectedText}\n\nReturn ONLY the modified text, nothing else.`;
    } else {
      const systemPrompt = ACTION_PROMPTS[action];
      if (!systemPrompt) {
        return badRequest('Invalid action');
      }
      prompt = `${systemPrompt}\n\nText:\n${selectedText}`;
    }

    const result = await generateContent('inline_edit', prompt);
    return NextResponse.json({ data: { suggested: result } });
  } catch (err) {
    return serverError(err, "POST ai inline failed");
  }
}
