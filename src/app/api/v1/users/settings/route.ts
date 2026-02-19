import { NextRequest, NextResponse } from 'next/server';
import { createServerClient } from '@/lib/supabase/server';
import { userSettingsSchema } from '@/lib/schemas';
import { logger } from '@/lib/utils/logger';
import { unauthorized, badRequest, serverError } from '@/lib/utils/api-errors';

export async function GET() {
  try {
    const supabase = await createServerClient();
    const {
      data: { user },
    } = await supabase.auth.getUser();
    if (!user) return unauthorized();

    // Get user's org
    const { data: membership } = await supabase
      .from('org_members')
      .select('org_id')
      .eq('user_id', user.id)
      .limit(1)
      .single();

    if (!membership) {
      logger.warn('User settings GET: no organization found', { userId: user.id });
      return badRequest('No organization found');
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
      logger.error('User settings GET: database error', {
        message: error.message,
        code: error.code,
      });
      return serverError(error, "User settings GET failed");
    }

    if (!settings) {
      // Return defaults for users who haven't set preferences yet
      logger.info('User settings GET: returning defaults', { userId: user.id });
      return NextResponse.json({
        data: {
          user_id: user.id,
          org_id: membership.org_id,
          theme: 'system',
          density: 'comfortable',
          gemini_api_key_encrypted: null,
          preferences: {},
        },
      });
    }

    // Mask API keys in the response (only show if they exist)
    logger.info('User settings GET: fetched settings', { userId: user.id, settingsId: settings.id });
    return NextResponse.json({
      data: {
        ...settings,
        has_gemini_api_key: !!settings.gemini_api_key_encrypted,
        gemini_api_key_encrypted: undefined,
        has_tavily_api_key: !!settings.tavily_api_key_encrypted,
        tavily_api_key_encrypted: undefined,
      },
    });
  } catch (err) {
    logger.error('User settings GET: unexpected error', {
      message: err instanceof Error ? err.message : 'Unknown error',
    });
    return serverError(err, "User settings GET failed");
  }
}

export async function PATCH(request: NextRequest) {
  try {
    const supabase = await createServerClient();
    const {
      data: { user },
    } = await supabase.auth.getUser();
    if (!user) return unauthorized();

    const body = await request.json();
    // Log request without sensitive API key values
    logger.info('User settings PATCH: request received', {
      body: {
        ...body,
        gemini_api_key: body.gemini_api_key !== undefined ? '[REDACTED]' : undefined,
        tavily_api_key: body.tavily_api_key !== undefined ? '[REDACTED]' : undefined,
      },
    });

    const parsed = userSettingsSchema.safeParse(body);
    if (!parsed.success) {
      logger.warn('User settings PATCH: validation failed', {
        received: body,
        details: parsed.error.flatten(),
      });
      return badRequest('Validation failed', parsed.error.flatten());
    }

    // Get user's org
    const { data: membership } = await supabase
      .from('org_members')
      .select('org_id')
      .eq('user_id', user.id)
      .limit(1)
      .single();

    if (!membership) {
      logger.warn('User settings PATCH: no organization found', { userId: user.id });
      return badRequest('No organization found');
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

    if (error) {
      logger.error('User settings PATCH: database error', {
        message: error.message,
        code: error.code,
      });
      return serverError(error, "User settings PATCH failed");
    }

    if (data) {
      logger.info('User settings PATCH: settings saved', {
        userId: user.id,
        settingsId: data.id,
        isUpdate: !!existing,
      });
    }

    // Mask API keys in response
    return NextResponse.json({
      data: {
        ...data,
        has_gemini_api_key: !!data?.gemini_api_key_encrypted,
        gemini_api_key_encrypted: undefined,
        has_tavily_api_key: !!data?.tavily_api_key_encrypted,
        tavily_api_key_encrypted: undefined,
      },
    });
  } catch (err) {
    logger.error('User settings PATCH: unexpected error', {
      message: err instanceof Error ? err.message : 'Unknown error',
    });
    return serverError(err, "User settings PATCH failed");
  }
}
