import { NextRequest, NextResponse } from 'next/server'
import { createServerClient } from '@/lib/supabase/server'
import { createAdminClient } from '@/lib/supabase/admin'
import { generateContent } from '@/lib/grc/ai/models'
import { unauthorized, badRequest, serverError } from '@/lib/utils/api-errors'
import { debugLog } from '@/lib/utils/debug-logger'
import type { SectionEdit } from '@/lib/grc/ai/generate-policy-edits'

const SRC = 'api/ai/chat-edits'

const DEFAULT_ORG_ID = '00000000-0000-0000-0000-000000000001'
const DEFAULT_PROJECT_ID = '00000000-0000-0000-0000-000000000002'

export async function POST(request: NextRequest) {
  try {
    const supabase = await createServerClient()
    const { data: { user } } = await supabase.auth.getUser()
    if (!user) return unauthorized()

    const body = await request.json()
    const { documentId, direction } = body as { documentId: string; direction: string }

    if (!documentId) return badRequest('documentId is required')
    if (!direction || typeof direction !== 'string' || !direction.trim()) {
      return badRequest('direction is required')
    }

    const admin = createAdminClient()

    // Fetch document metadata
    const { data: doc }: any = await admin
      .from('documents' as any)
      .select('id, title, policy_domain')
      .eq('id', documentId)
      .single()

    if (!doc) return badRequest('Document not found')

    // Fetch sections with active content
    const { data: sections }: any = await admin
      .from('document_sections' as any)
      .select('id, title, order_index, depth, active_version_id')
      .eq('document_id', documentId)
      .order('order_index')

    if (!sections || sections.length === 0) {
      return badRequest('Document has no sections')
    }

    // Batch-fetch active version content
    const activeVersionIds = sections
      .map((s: any) => s.active_version_id)
      .filter(Boolean)

    const contentMap = new Map<string, string>()
    if (activeVersionIds.length > 0) {
      const { data: versions }: any = await admin
        .from('section_versions' as any)
        .select('id, content')
        .in('id', activeVersionIds)

      for (const v of versions || []) {
        contentMap.set(v.id, v.content || '')
      }
    }

    // Build document context for the AI
    const sectionContext = sections.map((s: any) => {
      const content = s.active_version_id ? (contentMap.get(s.active_version_id) || '') : ''
      return `## ${s.title} [section_id: ${s.id}]\n${content || '(empty section)'}`
    }).join('\n\n')

    const prompt = `You are a GRC policy editor. The user wants to modify an existing document based on their direction.

DOCUMENT: ${doc.title}
${doc.policy_domain ? `POLICY DOMAIN: ${doc.policy_domain}` : ''}

CURRENT DOCUMENT SECTIONS:
${sectionContext}

USER DIRECTION:
${direction}

Based on the user's direction, generate section-level edits.

CRITICAL RULES:
1. ALWAYS prefer "modify_section" over "add_section". If the content belongs in an existing section, modify that section — do NOT create a new section with the same or similar title.
2. When using "modify_section", you MUST set "section_id" to the exact UUID shown in [section_id: ...] above. Never use null for modify_section.
3. Only use "add_section" when the content truly doesn't fit in ANY existing section.
4. When modifying a section, preserve existing content and add/change only what's needed.
5. Use formal policy language with "shall" for requirements.
6. Keep changes focused and proportional to the user's request.
7. For new sections, write 400-800 words of substantive content.
8. For modifications, include the COMPLETE updated section text (existing + changes).

Respond with ONLY a JSON array of edit objects. No markdown fences, no explanation text.
Each object must have:
- "section_id": string (the exact section UUID from above) or null (ONLY for truly new sections)
- "section_title": string
- "edit_type": "modify_section" or "add_section"
- "original_content": string or null
- "proposed_content": string (the full new/updated content)
- "rationale": string (brief explanation of what changed)
- "requirements_addressed": string[] (relevant requirement IDs, or empty array)

JSON array:`

    debugLog.info(SRC, 'Calling AI for chat edits', {
      documentId,
      direction: direction.slice(0, 200),
      sectionCount: sections.length,
    })

    const raw = await generateContent('policy_generation', prompt, { maxTokens: 8192 })

    debugLog.info(SRC, 'AI response received', {
      responseLength: raw.length,
      firstChars: raw.slice(0, 200),
      lastChars: raw.slice(-200),
    })

    // Robust JSON extraction — AI often wraps in markdown fences or adds prose
    let edits: SectionEdit[] | null = null
    let parseError: string | null = null

    // Strategy 1: strip markdown fences and parse directly
    let jsonStr = raw.trim()
    // Remove leading/trailing markdown fences (``` or ```json)
    jsonStr = jsonStr.replace(/^```(?:json|JSON)?\s*\n?/, '').replace(/\n?\s*```\s*$/, '')

    try {
      const parsed = JSON.parse(jsonStr)
      edits = Array.isArray(parsed) ? parsed : null
    } catch (e1) {
      parseError = e1 instanceof Error ? e1.message : String(e1)
      debugLog.warn(SRC, 'Direct parse failed, trying extraction', { error: parseError })

      // Strategy 2: extract the outermost [...] from anywhere in the response
      // Use a bracket-counting approach instead of greedy regex to handle nested structures
      const startIdx = raw.indexOf('[')
      if (startIdx !== -1) {
        let depth = 0
        let endIdx = -1
        for (let i = startIdx; i < raw.length; i++) {
          if (raw[i] === '[') depth++
          else if (raw[i] === ']') {
            depth--
            if (depth === 0) { endIdx = i; break }
          }
        }

        if (endIdx !== -1) {
          const extracted = raw.slice(startIdx, endIdx + 1)
          try {
            const parsed = JSON.parse(extracted)
            edits = Array.isArray(parsed) ? parsed : null
            parseError = null
          } catch (e2) {
            parseError = e2 instanceof Error ? e2.message : String(e2)
            debugLog.warn(SRC, 'Bracket extraction also failed', {
              error: parseError,
              extractedLength: extracted.length,
              extractedStart: extracted.slice(0, 200),
            })

            // Strategy 3: try fixing common JSON issues (trailing commas, single quotes)
            try {
              const fixed = extracted
                .replace(/,\s*([}\]])/g, '$1')  // remove trailing commas
                .replace(/'/g, '"')               // single quotes → double quotes
              const parsed = JSON.parse(fixed)
              edits = Array.isArray(parsed) ? parsed : null
              parseError = null
            } catch (e3) {
              parseError = e3 instanceof Error ? e3.message : String(e3)
              debugLog.error(SRC, 'All JSON parse strategies failed', {
                error: parseError,
                rawLength: raw.length,
                rawFirst500: raw.slice(0, 500),
              })
            }
          }
        }
      }
    }

    if (!edits) {
      return NextResponse.json(
        { error: `AI returned unparseable response. ${parseError || 'Please try again.'}` },
        { status: 502 }
      )
    }

    edits = edits.filter(e =>
      e &&
      typeof e === 'object' &&
      e.proposed_content &&
      e.section_title &&
      (e.edit_type === 'modify_section' || e.edit_type === 'add_section')
    )

    debugLog.info(SRC, 'Edits parsed successfully', {
      editCount: edits.length,
      editTypes: edits.map(e => e.edit_type),
      sectionTitles: edits.map(e => e.section_title),
    })

    if (edits.length === 0) {
      return NextResponse.json(
        { error: 'AI did not produce any valid edits for this direction.' },
        { status: 422 }
      )
    }

    // Fill in original_content for modify edits from our fetched data
    for (const edit of edits) {
      if (edit.edit_type === 'modify_section' && edit.section_id) {
        const section = sections.find((s: any) => s.id === edit.section_id)
        if (section?.active_version_id) {
          edit.original_content = contentMap.get(section.active_version_id) || null
        }
      }
    }

    const summary = `${edits.length} edit${edits.length !== 1 ? 's' : ''} proposed: ${edits.map(e => e.section_title).join(', ')}`

    return NextResponse.json({ data: { edits, summary } })
  } catch (err) {
    return serverError(err, 'POST chat-edits failed')
  }
}
