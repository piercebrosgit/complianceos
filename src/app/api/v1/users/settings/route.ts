import { NextRequest, NextResponse } from 'next/server';
import { createServerClient } from '@/lib/supabase/server';
import { userSettingsSchema } from '@/lib/schemas';

export async function GET() {
  try {
    const supabase = await createServerClient();
    const {
      data: { user },
    } = await supabase.auth.getUser();
    if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

    // Get user's org
    const { data: membership } = await supabase
      .from('org_members')
      .select('org_id')
      .eq('user_id', user.id)
      .limit(1)
      .single();

    if (!membership) {
      return NextResponse.json({ error: 'No organization found' }, { status: 400 });
    }

    // Fetch user settings
    const { data: settings, error } = await supabase
      .from('user_settings')
      .select('*')
      .eq('user_id', user.id)
      .eq('org_id', membership.org_id)
      .single();

    if (error && error.code !== 'PGRST116') {
      // PGRST116 = no rows found, which is fine for new users
      return NextResponse.json({ error: error.message }, { status: 500 });
    }

    if (!settings) {
      // Return defaults for users who haven't set preferences yet
      return NextResponse.json({
        data: {
          user_id: user.id,
          org_id: membership.org_id,
          theme: 'system',
          density: 'comfortable',
          gemini_api_key_encrypted: null,
          tavily_api_key_encrypted: null,
          preferences: {},
        },
      });
    }

    // Mask API keys in the response (only show if they exist)
    return NextResponse.json({
      data: {
        ...settings,
        has_gemini_api_key: !!settings.gemini_api_key_encrypted,
        has_tavily_api_key: !!settings.tavily_api_key_encrypted,
        gemini_api_key_encrypted: undefined,
        tavily_api_key_encrypted: undefined,
      },
    });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : 'Internal server error' },
      { status: 500 }
    );
  }
}

export async function PATCH(request: NextRequest) {
  try {
    const supabase = await createServerClient();
    const {
      data: { user },
    } = await supabase.auth.getUser();
    if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

    const body = await request.json();
    const parsed = userSettingsSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: 'Validation failed', details: parsed.error.flatten() },
        { status: 400 }
      );
    }

    // Get user's org
    const { data: membership } = await supabase
      .from('org_members')
      .select('org_id')
      .eq('user_id', user.id)
      .limit(1)
      .single();

    if (!membership) {
      return NextResponse.json({ error: 'No organization found' }, { status: 400 });
    }

    // Build the update payload
    const updatePayload: Record<string, unknown> = {
      updated_at: new Date().toISOString(),
    };

    if (parsed.data.theme !== undefined) updatePayload.theme = parsed.data.theme;
    if (parsed.data.density !== undefined) updatePayload.density = parsed.data.density;
    if (parsed.data.preferences !== undefined) updatePayload.preferences = parsed.data.preferences;

    // Handle API keys - store them encrypted (in production, use proper encryption)
    if (parsed.data.gemini_api_key !== undefined) {
      updatePayload.gemini_api_key_encrypted = parsed.data.gemini_api_key || null;
    }
    if (parsed.data.tavily_api_key !== undefined) {
      updatePayload.tavily_api_key_encrypted = parsed.data.tavily_api_key || null;
    }

    // Check if settings already exist
    const { data: existing } = await supabase
      .from('user_settings')
      .select('id')
      .eq('user_id', user.id)
      .eq('org_id', membership.org_id)
      .single();

    let data;
    let error;

    if (existing) {
      // Update existing settings
      const result = await supabase
        .from('user_settings')
        .update(updatePayload)
        .eq('user_id', user.id)
        .eq('org_id', membership.org_id)
        .select()
        .single();
      data = result.data;
      error = result.error;
    } else {
      // Create new settings (upsert)
      const result = await supabase
        .from('user_settings')
        .insert({
          user_id: user.id,
          org_id: membership.org_id,
          theme: parsed.data.theme ?? 'system',
          density: parsed.data.density ?? 'comfortable',
          preferences: JSON.parse(JSON.stringify(parsed.data.preferences ?? {})),
          gemini_api_key_encrypted: parsed.data.gemini_api_key || null,
          tavily_api_key_encrypted: parsed.data.tavily_api_key || null,
        })
        .select()
        .single();
      data = result.data;
      error = result.error;
    }

    if (error) return NextResponse.json({ error: error.message }, { status: 500 });

    // Mask API keys in response
    return NextResponse.json({
      data: {
        ...data,
        has_gemini_api_key: !!data?.gemini_api_key_encrypted,
        has_tavily_api_key: !!data?.tavily_api_key_encrypted,
        gemini_api_key_encrypted: undefined,
        tavily_api_key_encrypted: undefined,
      },
    });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : 'Internal server error' },
      { status: 500 }
    );
  }
}
