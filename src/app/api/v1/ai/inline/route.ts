import { NextRequest, NextResponse } from 'next/server';
import { createServerClient } from '@/lib/supabase/server';
import { generateContent } from '@/lib/ai/gemini';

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
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const body = await request.json();
    const { action, selectedText, customInstruction } = body as {
      action: string;
      selectedText: string;
      customInstruction?: string;
    };

    if (!selectedText || !action) {
      return NextResponse.json(
        { error: 'Missing required fields: action, selectedText' },
        { status: 400 }
      );
    }

    let prompt: string;
    if (action === 'custom' && customInstruction) {
      prompt = `${customInstruction}\n\nText:\n${selectedText}\n\nReturn ONLY the modified text, nothing else.`;
    } else {
      const systemPrompt = ACTION_PROMPTS[action];
      if (!systemPrompt) {
        return NextResponse.json({ error: 'Invalid action' }, { status: 400 });
      }
      prompt = `${systemPrompt}\n\nText:\n${selectedText}`;
    }

    const result = await generateContent(prompt, {
      temperature: 0.4,
      maxOutputTokens: 2048,
    });

    return NextResponse.json({ data: { suggested: result.text } });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : 'Internal server error' },
      { status: 500 }
    );
  }
}
