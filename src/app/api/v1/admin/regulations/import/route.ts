import { NextResponse } from 'next/server'
import { createAdminClient } from '@/lib/supabase/admin'
import { REGULATION_SEED_DATA, SEED_VERSION } from '@/lib/grc/config/regulation-seed-data'
import { normalizeRegulation } from '@/lib/grc/compliance/normalize-requirements'

/**
 * POST /api/v1/admin/regulations/import
 * Import or update regulation seed data via idempotent upserts.
 * Zero LLM cost — pure static data.
 */
export async function POST() {
  try {
    const supabase = createAdminClient()
    const now = new Date().toISOString()

    let imported = 0
    let updated = 0
    const errors: { name: string; error: string }[] = []

    for (const entry of REGULATION_SEED_DATA) {
      const { data: existing }: any = await supabase
        .from('regulations' as any)
        .select('id')
        .eq('name', entry.name)
        .eq('jurisdiction', entry.jurisdiction)
        .maybeSingle()

      const record = {
        name: entry.name,
        full_name: entry.full_name,
        jurisdiction: entry.jurisdiction,
        reg_type: entry.reg_type,
        description: entry.description,
        effective_date: entry.effective_date,
        last_amended: entry.last_amended,
        source_url: entry.source_url,
        status: entry.status,
        topics: entry.topics,
        requirements_json: entry.requirements_json,
        change_log: entry.change_log,
        imported_at: now,
        seed_version: SEED_VERSION,
      }

      if (existing) {
        const { error }: any = await supabase
          .from('regulations' as any)
          .update(record)
          .eq('id', existing.id)

        if (error) {
          errors.push({ name: entry.name, error: error.message })
        } else {
          updated++
          // Auto-normalize requirements after update
          await normalizeRegulation(existing.id).catch(() => {})
        }
      } else {
        const { data: inserted, error }: any = await supabase
          .from('regulations' as any)
          .insert(record)
          .select('id')
          .single()

        if (error) {
          errors.push({ name: entry.name, error: error.message })
        } else {
          imported++
          // Auto-normalize requirements after insert
          if (inserted) {
            await normalizeRegulation(inserted.id).catch(() => {})
          }
        }
      }
    }

    return NextResponse.json({
      data: { imported, updated, errors, seed_version: SEED_VERSION },
      meta: { total_in_seed: REGULATION_SEED_DATA.length },
    })
  } catch (err: any) {
    return NextResponse.json({ error: err.message }, { status: 500 })
  }
}
