import { NextRequest, NextResponse } from 'next/server'
import { createAdminClient } from '@/lib/supabase/admin'
import { invalidateConfigCache } from '@/lib/grc/ai/models'

// Default configs for any functions not yet in the DB
const REQUIRED_FUNCTIONS: Array<{ function_name: string; display_name: string; model_id: string; temperature: number; max_tokens: number }> = [
  { function_name: 'policy_generation', display_name: 'Policy Generation', model_id: 'google/gemini-2.5-flash', temperature: 0.7, max_tokens: 16384 },
  { function_name: 'website_scan', display_name: 'Website Scan', model_id: 'google/gemini-2.5-flash-lite', temperature: 0.1, max_tokens: 2000 },
  { function_name: 'questionnaire_answer', display_name: 'Questionnaire Answer', model_id: 'google/gemini-2.5-flash', temperature: 0.7, max_tokens: 8192 },
  { function_name: 'contract_analysis', display_name: 'Contract Analysis', model_id: 'google/gemini-2.5-flash', temperature: 0.7, max_tokens: 8192 },
  { function_name: 'gap_analysis', display_name: 'Gap Analysis', model_id: 'google/gemini-2.5-flash', temperature: 0.7, max_tokens: 8192 },
  { function_name: 'compliance_screen', display_name: 'Compliance Screening', model_id: 'google/gemini-2.5-flash-lite', temperature: 0.1, max_tokens: 500 },
  { function_name: 'compliance_analysis', display_name: 'Compliance Analysis', model_id: 'google/gemini-2.5-flash', temperature: 0.3, max_tokens: 4096 },
  { function_name: 'compliance_review', display_name: 'Compliance Review', model_id: 'google/gemini-2.5-flash', temperature: 0.3, max_tokens: 8192 },
  { function_name: 'feed_classification', display_name: 'Feed Classification', model_id: 'google/gemini-2.5-flash-lite', temperature: 0.1, max_tokens: 500 },
  { function_name: 'requirement_extraction', display_name: 'Requirement Extraction', model_id: 'google/gemini-2.5-flash', temperature: 0.3, max_tokens: 4096 },
  { function_name: 'inline_edit', display_name: 'Inline Edit', model_id: 'google/gemini-2.5-flash', temperature: 0.4, max_tokens: 2048 },
  { function_name: 'document_chat', display_name: 'Document Chat', model_id: 'google/gemini-2.5-flash', temperature: 0.7, max_tokens: 4096 },
]

/**
 * GET /api/v1/admin/models
 * Returns current model configs from grc_model_configs table.
 * Auto-seeds any missing function entries.
 */
export async function GET() {
  try {
    const supabase = createAdminClient()
    const { data, error }: any = await supabase
      .from('grc_model_configs' as any)
      .select('*')
      .order('function_name')

    if (error) {
      return NextResponse.json({ error: error.message }, { status: 500 })
    }

    // Auto-seed missing functions
    const existing = new Set((data || []).map((d: any) => d.function_name))
    const missing = REQUIRED_FUNCTIONS.filter(f => !existing.has(f.function_name))
    if (missing.length > 0) {
      await supabase.from('grc_model_configs' as any).insert(missing)
      // Re-fetch to include newly inserted rows
      const { data: refreshed }: any = await supabase
        .from('grc_model_configs' as any)
        .select('*')
        .order('function_name')
      return NextResponse.json({ data: refreshed || data })
    }

    return NextResponse.json({ data })
  } catch (err: any) {
    return NextResponse.json({ error: err.message }, { status: 500 })
  }
}

/**
 * PUT /api/v1/admin/models
 * Updates a single function's model config
 * Body: { function_name, model_id, temperature?, max_tokens? }
 */
export async function PUT(req: NextRequest) {
  try {
    const body = await req.json()
    const { function_name, model_id, temperature, max_tokens } = body

    if (!function_name || !model_id) {
      return NextResponse.json({ error: 'function_name and model_id are required' }, { status: 400 })
    }

    const supabase = createAdminClient()

    const update: Record<string, any> = {
      model_id,
      updated_at: new Date().toISOString(),
    }
    if (temperature !== undefined) update.temperature = temperature
    if (max_tokens !== undefined) update.max_tokens = max_tokens

    const { data, error }: any = await supabase
      .from('grc_model_configs' as any)
      .update(update)
      .eq('function_name', function_name)
      .select()
      .single()

    if (error) {
      return NextResponse.json({ error: error.message }, { status: 500 })
    }

    // Invalidate the in-memory cache so next request picks up the change
    invalidateConfigCache()

    return NextResponse.json({ data })
  } catch (err: any) {
    return NextResponse.json({ error: err.message }, { status: 500 })
  }
}
