import { NextRequest, NextResponse } from 'next/server'
import { createAdminClient } from '@/lib/supabase/admin'
import type { SectionEdit } from '@/lib/grc/ai/generate-policy-edits'

const DEFAULT_ORG_ID = '00000000-0000-0000-0000-000000000001'
const DEFAULT_PROJECT_ID = '00000000-0000-0000-0000-000000000002'

export async function POST(request: NextRequest) {
  try {
    const body = await request.json()
    const { documentId, edits, source } = body as {
      documentId: string
      edits: SectionEdit[]
      source?: 'compliance_edit' | 'chat_edit'
    }
    const editSource = source || 'compliance_edit'

    if (!documentId) {
      return NextResponse.json({ error: 'documentId is required' }, { status: 400 })
    }
    if (!edits || !Array.isArray(edits) || edits.length === 0) {
      return NextResponse.json({ error: 'edits array is required' }, { status: 400 })
    }

    const supabase = createAdminClient()
    const applied: string[] = []

    // Pre-fetch all existing sections for this document (used to de-dup add_section edits)
    const { data: existingSections }: any = await supabase
      .from('document_sections' as any)
      .select('id, title')
      .eq('document_id', documentId)

    const existingSectionList: { id: string; title: string }[] = existingSections || []

    for (const edit of edits) {
      // Determine effective edit type — if AI says "add_section" but a section with
      // the same/similar title already exists, convert to "modify_section" instead
      // of creating a duplicate at the end of the document.
      let effectiveType = edit.edit_type
      let effectiveSectionId = edit.section_id

      if (effectiveType === 'add_section' && edit.section_title) {
        const targetLower = edit.section_title.toLowerCase().trim()
        const match = existingSectionList.find(s => {
          const existing = s.title.toLowerCase().trim()
          // Exact match, or one is a substring of the other
          return existing === targetLower ||
            existing.includes(targetLower) ||
            targetLower.includes(existing)
        })
        if (match) {
          console.log(`[apply-edits] Converting add_section to modify_section — "${edit.section_title}" matches existing "${match.title}" (${match.id})`)
          effectiveType = 'modify_section'
          effectiveSectionId = match.id
        }
      }

      if (effectiveType === 'modify_section' && effectiveSectionId) {
        // Create a new section_version with edit_source = 'ai'
        const { data: version, error: vErr }: any = await supabase
          .from('section_versions' as any)
          .insert({
            org_id: DEFAULT_ORG_ID,
            project_id: DEFAULT_PROJECT_ID,
            section_id: effectiveSectionId,
            content: edit.proposed_content,
            edit_source: 'ai',
            context_used: JSON.stringify({
              type: editSource,
              requirements_addressed: edit.requirements_addressed,
              rationale: edit.rationale,
            }),
          })
          .select('id')
          .single()

        if (vErr) {
          console.error(`Failed to create version for section ${effectiveSectionId}:`, vErr)
          continue
        }

        // Set as pending_version_id (user must accept before it becomes active)
        await supabase
          .from('document_sections' as any)
          .update({ pending_version_id: version.id })
          .eq('id', effectiveSectionId)

        applied.push(effectiveSectionId)
      } else if (effectiveType === 'add_section') {
        // Truly new section — no existing section with this title
        // Get max order_index for this document
        const { data: maxOrder }: any = await supabase
          .from('document_sections' as any)
          .select('order_index')
          .eq('document_id', documentId)
          .order('order_index', { ascending: false })
          .limit(1)
          .single()

        const nextOrder = (maxOrder?.order_index ?? -1) + 1

        // Create the new section
        const { data: newSection, error: sErr }: any = await supabase
          .from('document_sections' as any)
          .insert({
            org_id: DEFAULT_ORG_ID,
            project_id: DEFAULT_PROJECT_ID,
            document_id: documentId,
            title: edit.section_title,
            order_index: nextOrder,
            depth: 1,
          })
          .select('id')
          .single()

        if (sErr) {
          console.error(`Failed to create section "${edit.section_title}":`, sErr)
          continue
        }

        // Track so subsequent edits in the same batch can find it
        existingSectionList.push({ id: newSection.id, title: edit.section_title })

        // Create the version
        const { data: version, error: vErr }: any = await supabase
          .from('section_versions' as any)
          .insert({
            org_id: DEFAULT_ORG_ID,
            project_id: DEFAULT_PROJECT_ID,
            section_id: newSection.id,
            content: edit.proposed_content,
            edit_source: 'ai',
            context_used: JSON.stringify({
              type: editSource,
              requirements_addressed: edit.requirements_addressed,
              rationale: edit.rationale,
            }),
          })
          .select('id')
          .single()

        if (vErr) {
          console.error(`Failed to create version for new section "${edit.section_title}":`, vErr)
          continue
        }

        // Set as pending (user review required)
        await supabase
          .from('document_sections' as any)
          .update({ pending_version_id: version.id })
          .eq('id', newSection.id)

        applied.push(newSection.id)
      }
    }

    // Update the document's updated_at timestamp (but do NOT change status to draft —
    // that would remove the policy from active gap coverage until re-activated)
    if (applied.length > 0) {
      try {
        await supabase
          .from('documents' as any)
          .update({ updated_at: new Date().toISOString() })
          .eq('id', documentId)
      } catch {
        // Column may not exist if migration 00015 not applied — non-blocking
      }
    }

    // Create policy-regulation mappings for requirements addressed by these edits.
    // This closes the feedback loop: AI edits address gaps → mappings are created →
    // gap analysis sees the policy covers those requirements → gaps resolve.
    const allControlIds = new Set<string>()
    for (const edit of edits) {
      if (edit.requirements_addressed) {
        for (const ref of edit.requirements_addressed) {
          if (ref && typeof ref === 'string') allControlIds.add(ref)
        }
      }
    }

    if (allControlIds.size > 0) {
      try {
        // Look up requirement UUIDs from control_id strings
        const { data: matchedReqs }: any = await supabase
          .from('regulation_requirements' as any)
          .select('id, control_id')
          .in('control_id', Array.from(allControlIds))

        if (matchedReqs && matchedReqs.length > 0) {
          for (const req of matchedReqs) {
            // Upsert mapping — create if not exists, reactivate if deactivated
            const { data: existing }: any = await supabase
              .from('policy_regulation_mappings' as any)
              .select('id, is_active')
              .eq('policy_id', documentId)
              .eq('requirement_id', req.id)
              .maybeSingle()

            if (existing) {
              if (!existing.is_active) {
                await supabase
                  .from('policy_regulation_mappings' as any)
                  .update({
                    is_active: true,
                    mapping_method: 'ai_content_match',
                    relevance_score: 0.9,
                    updated_at: new Date().toISOString(),
                  })
                  .eq('id', existing.id)
              }
            } else {
              await supabase
                .from('policy_regulation_mappings' as any)
                .insert({
                  policy_id: documentId,
                  requirement_id: req.id,
                  mapping_method: 'ai_content_match',
                  relevance_score: 0.9,
                  is_active: true,
                })
            }
          }
          console.log(`[apply-edits] Created/updated ${matchedReqs.length} policy-regulation mappings for ${allControlIds.size} control IDs`)
        }
      } catch (mapErr) {
        // Non-blocking — mappings table may not exist
        console.warn('[apply-edits] Failed to create policy-regulation mappings:', mapErr)
      }
    }

    return NextResponse.json({
      data: {
        applied_count: applied.length,
        section_ids: applied,
      },
    })
  } catch (err) {
    console.error('Apply edits failed:', err)
    return NextResponse.json(
      { error: err instanceof Error ? err.message : 'Failed to apply edits' },
      { status: 500 }
    )
  }
}
