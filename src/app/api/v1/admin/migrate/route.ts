import { NextResponse } from 'next/server'
import { createAdminClient } from '@/lib/supabase/admin'

// Run GRC schema migration by creating tables via Supabase client
// This avoids needing direct database access
export async function POST() {
  const supabase = createAdminClient()
  const results: string[] = []
  const errors: string[] = []

  // We can't run raw DDL SQL via PostgREST, so we use Supabase's
  // built-in schema support. Instead, we'll verify tables exist
  // and create a helper to test table access.

  const tables = [
    'documents',
    'document_sections',
    'document_versions',
    'document_categories',
    'regulations',
    'regulation_requirements',
    'standards',
    'compliance_alerts',
    'compliance_assessments',
    'compliance_scores',
    'policy_regulation_mappings',
    'regulatory_feed_sources',
    'regulatory_feed_items',
    'gap_analyses',
    'questionnaires',
    'questionnaire_items',
    'vendors',
    'vendor_assessments',
    'grc_processes',
    'process_executions',
    'grc_model_configs',
  ]

  for (const table of tables) {
    const { error }: any = await supabase.from(table as any).select('id').limit(1)
    if (error) {
      errors.push(`${table}: ${error.code} - ${error.message}`)
    } else {
      results.push(`${table}: OK`)
    }
  }

  // Check organizations columns
  const { data: org, error: orgError } = await supabase
    .from('organizations')
    .select('id, onboarding_profile, onboarding_completed_at')
    .limit(1)

  if (orgError) {
    errors.push(`organizations columns: ${orgError.message}`)
  } else {
    results.push('organizations columns: OK')
  }

  return NextResponse.json({
    message: errors.length > 0
      ? 'Some tables are missing. Run the GRC schema migration in the Supabase SQL Editor.'
      : 'All tables verified successfully.',
    existing: results,
    missing: errors,
    instruction: errors.length > 0
      ? 'Go to your Supabase dashboard SQL Editor and run the GRC schema migration SQL.'
      : null,
  })
}
