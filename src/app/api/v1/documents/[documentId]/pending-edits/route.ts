import { NextRequest, NextResponse } from 'next/server'
import { createServerClient } from '@/lib/supabase/server'
import { createAdminClient } from '@/lib/supabase/admin'
import { unauthorized, serverError } from '@/lib/utils/api-errors'

export async function GET(
  _request: NextRequest,
  { params }: { params: Promise<{ documentId: string }> }
) {
  try {
    const { documentId } = await params

    const supabase = await createServerClient()
    const { data: { user } } = await supabase.auth.getUser()
    if (!user) return unauthorized()

    const admin = createAdminClient()

    // Fetch sections that have a pending_version_id
    const { data: sections }: any = await admin
      .from('document_sections' as any)
      .select('id, title, order_index, active_version_id, pending_version_id')
      .eq('document_id', documentId)
      .not('pending_version_id', 'is', null)
      .order('order_index')

    if (!sections || sections.length === 0) {
      return NextResponse.json({ data: { edits: [] } })
    }

    // Collect all version IDs we need to fetch
    const versionIds: string[] = []
    for (const s of sections) {
      if (s.active_version_id) versionIds.push(s.active_version_id)
      if (s.pending_version_id) versionIds.push(s.pending_version_id)
    }

    // Batch-fetch all version content
    const contentMap = new Map<string, { content: string; context_used: string | null }>()
    if (versionIds.length > 0) {
      const { data: versions }: any = await admin
        .from('section_versions' as any)
        .select('id, content, context_used')
        .in('id', versionIds)

      for (const v of versions || []) {
        contentMap.set(v.id, { content: v.content || '', context_used: v.context_used })
      }
    }

    // Build response
    const edits = sections.map((s: any) => {
      const activeVersion = s.active_version_id ? contentMap.get(s.active_version_id) : null
      const pendingVersion = s.pending_version_id ? contentMap.get(s.pending_version_id) : null

      let context = null
      if (pendingVersion?.context_used) {
        try {
          context = JSON.parse(pendingVersion.context_used)
        } catch { /* ignore */ }
      }

      return {
        section_id: s.id,
        section_title: s.title,
        pending_version_id: s.pending_version_id,
        active_version_id: s.active_version_id,
        active_content: activeVersion?.content || null,
        pending_content: pendingVersion?.content || '',
        context,
      }
    })

    return NextResponse.json({ data: { edits } })
  } catch (err) {
    return serverError(err, 'GET pending-edits failed')
  }
}
