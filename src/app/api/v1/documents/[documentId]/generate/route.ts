import { NextRequest, NextResponse } from 'next/server'
import { createAdminClient } from '@/lib/supabase/admin'
import { generatePolicy } from '@/lib/grc/ai/generate-policy'
import { buildDoNotCoverLedger } from '@/lib/grc/ai/build-ledger'
import { POLICY_TEMPLATES } from '@/lib/grc/config/policy-templates'
import { debugLog } from '@/lib/utils/debug-logger'

const SRC = 'api/documents/generate'
const DEFAULT_ORG_ID = '00000000-0000-0000-0000-000000000001'
const DEFAULT_PROJECT_ID = '00000000-0000-0000-0000-000000000002'

export async function POST(req: NextRequest, { params }: { params: Promise<{ documentId: string }> }) {
  const { documentId } = await params
  debugLog.separator(`GENERATE POLICY: ${documentId}`)
  debugLog.info(SRC, 'POST — start', { documentId })
  const startTime = Date.now()

  const supabase = createAdminClient()

  // Get document
  debugLog.info(SRC, 'Fetching document', { documentId })
  const { data: doc, error: docError } = await supabase
    .from('documents')
    .select('*')
    .eq('id', documentId)
    .single()

  if (docError || !doc) {
    debugLog.error(SRC, 'Document not found', { documentId, error: docError?.message })
    return NextResponse.json({ error: 'Document not found' }, { status: 404 })
  }
  // Cast: policy_domain and batch_id exist in DB but not in generated types
  const typedDoc = doc as any
  debugLog.info(SRC, 'Document found', {
    title: typedDoc.title,
    policy_domain: typedDoc.policy_domain,
    org_id: typedDoc.org_id,
    batch_id: typedDoc.batch_id,
  })

  // Get the template
  const template = POLICY_TEMPLATES.find(t => t.domain === typedDoc.policy_domain)
  if (!template) {
    debugLog.error(SRC, 'No template found', { policy_domain: typedDoc.policy_domain })
    return NextResponse.json({ error: 'No template found for this policy domain' }, { status: 400 })
  }
  debugLog.info(SRC, 'Template found', {
    domain: template.domain,
    display_name: template.display_name,
    sectionCount: template.sections.length,
  })

  // Get org profile
  debugLog.info(SRC, 'Fetching org profile')
  const { data: org, error: orgError }: any = await supabase
    .from('organizations' as any)
    .select('onboarding_profile, name')
    .eq('id', typedDoc.org_id || DEFAULT_ORG_ID)
    .single()

  if (orgError) {
    debugLog.warn(SRC, 'Org fetch error (using defaults)', { error: orgError.message })
  }

  const profile = org?.onboarding_profile || {}
  debugLog.info(SRC, 'Org profile loaded', {
    companyName: profile.companyName || org?.name || 'Organization',
    industry: profile.industry || 'Technology',
    frameworkCount: (profile.frameworks || []).length,
  })

  const orgContext = {
    companyName: profile.companyName || org?.name || 'Organization',
    industry: profile.industry || 'Technology',
    employeeCount: profile.employeeCount || 'Unknown',
    frameworks: profile.frameworks || [],
    infrastructure: profile.infrastructureType || 'cloud',
    description: profile.description || '',
    cloudProviders: profile.cloudProviders || [],
    dataTypes: profile.dataTypes || [],
    headquartersCountry: profile.headquartersCountry || '',
    operatingCountries: profile.operatingCountries || '',
  }

  // Get other policies in this batch for the do-not-cover ledger
  let otherPolicies: any[] = []
  if (typedDoc.batch_id) {
    debugLog.info(SRC, 'Fetching batch sibling policies', { batchId: typedDoc.batch_id })
    const { data } = await supabase
      .from('documents')
      .select('id, title, policy_domain')
      .eq('batch_id', typedDoc.batch_id)
      .neq('id', documentId)
    otherPolicies = data || []
    debugLog.info(SRC, 'Batch siblings found', {
      count: otherPolicies.length,
      domains: otherPolicies.map((p: any) => p.policy_domain),
    })
  }

  // Build the do-not-cover ledger
  const allDomains = [typedDoc.policy_domain, ...otherPolicies.map((p: any) => p.policy_domain).filter(Boolean)]
  const doNotCover = buildDoNotCoverLedger(
    typedDoc.policy_domain,
    allDomains,
    otherPolicies.map((p: any) => ({
      policy_domain: p.policy_domain,
      title: p.title,
      content: '',
    }))
  )
  debugLog.info(SRC, 'Do-not-cover ledger built', { entryCount: doNotCover.length })

  const batchPolicyNames = otherPolicies.map((p: any) => p.title)

  try {
    // Generate the full policy content via AI
    debugLog.info(SRC, 'Calling AI to generate policy content...', {
      templateDomain: template.domain,
      orgName: orgContext.companyName,
    })
    const aiStartTime = Date.now()

    const content = await generatePolicy({
      template,
      orgContext,
      doNotCover,
      batchPolicyNames,
    })

    const aiDuration = Date.now() - aiStartTime
    debugLog.info(SRC, 'AI generation complete', {
      contentLength: content.length,
      durationMs: aiDuration,
      durationSec: Math.round(aiDuration / 1000),
    })

    // Parse the generated content into sections and store them
    const headingRegex = /^(#{1,6})\s+(.+)$/gm
    const headings: { index: number; depth: number; title: string }[] = []
    let match: RegExpExecArray | null
    while ((match = headingRegex.exec(content)) !== null) {
      headings.push({ index: match.index, depth: match[1].length - 1, title: match[2].trim() })
    }
    debugLog.info(SRC, 'Content parsed', {
      headingCount: headings.length,
      headingTitles: headings.slice(0, 10).map(h => h.title),
    })

    // Delete existing sections for this document (regeneration)
    debugLog.info(SRC, 'Deleting existing sections')
    await supabase.from('document_sections').delete().eq('document_id', documentId)

    let storedSections = 0
    let storedVersions = 0

    if (headings.length === 0) {
      debugLog.warn(SRC, 'No headings found — storing as single section')
      const { data: sec, error: secErr } = await supabase
        .from('document_sections')
        .insert({
          document_id: documentId,
          org_id: typedDoc.org_id || DEFAULT_ORG_ID,
          project_id: typedDoc.project_id || DEFAULT_PROJECT_ID,
          title: typedDoc.title,
          depth: 0,
          order_index: 0,
          contract: {},
          runtime_status: 'drafted',
        })
        .select()
        .single()

      if (secErr) {
        debugLog.error(SRC, 'Failed to insert single section', { error: secErr.message })
      }

      if (sec) {
        storedSections++
        const { data: ver, error: verErr } = await (supabase
          .from('section_versions') as any)
          .insert({
            section_id: sec.id,
            org_id: typedDoc.org_id || DEFAULT_ORG_ID,
            project_id: typedDoc.project_id || DEFAULT_PROJECT_ID,
            content: content,
            edit_source: 'ai',
          })
          .select()
          .single()

        if (verErr) {
          debugLog.error(SRC, 'Failed to insert version for single section', { error: verErr.message })
        }

        if (ver) {
          storedVersions++
          await supabase.from('document_sections').update({ active_version_id: ver.id }).eq('id', sec.id)
        }
      }
    } else {
      // Parse into sections by heading
      for (let i = 0; i < headings.length; i++) {
        const heading = headings[i]
        const headingLineEnd = content.indexOf('\n', heading.index)
        const contentStart = headingLineEnd === -1 ? content.length : headingLineEnd + 1
        const contentEnd = i + 1 < headings.length ? headings[i + 1].index : content.length
        const sectionContent = content.slice(contentStart, contentEnd).trim()

        const { data: sec, error: secErr } = await supabase
          .from('document_sections')
          .insert({
            document_id: documentId,
            org_id: typedDoc.org_id || DEFAULT_ORG_ID,
            project_id: typedDoc.project_id || DEFAULT_PROJECT_ID,
            title: heading.title,
            depth: heading.depth,
            order_index: i,
            contract: {},
            runtime_status: 'drafted',
          })
          .select()
          .single()

        if (secErr) {
          debugLog.error(SRC, `Failed to insert section ${i}`, {
            title: heading.title,
            error: secErr.message,
          })
          continue
        }

        if (sec) {
          storedSections++
          const { data: ver, error: verErr } = await (supabase
            .from('section_versions') as any)
            .insert({
              section_id: sec.id,
              org_id: typedDoc.org_id || DEFAULT_ORG_ID,
              project_id: typedDoc.project_id || DEFAULT_PROJECT_ID,
              content: sectionContent,
              edit_source: 'ai',
            })
            .select()
            .single()

          if (verErr) {
            debugLog.error(SRC, `Failed to insert version for section ${i}`, {
              sectionId: sec.id,
              error: verErr.message,
            })
            continue
          }

          if (ver) {
            storedVersions++
            await supabase.from('document_sections').update({ active_version_id: ver.id }).eq('id', sec.id)
          }
        }
      }
    }

    const totalDuration = Date.now() - startTime
    debugLog.info(SRC, 'GENERATE COMPLETE', {
      documentId,
      title: typedDoc.title,
      contentLength: content.length,
      headings: headings.length,
      storedSections,
      storedVersions,
      aiDurationMs: aiDuration,
      totalDurationMs: totalDuration,
      totalDurationSec: Math.round(totalDuration / 1000),
    })

    return NextResponse.json({
      success: true,
      documentId,
      contentLength: content.length,
      sectionCount: Math.max(headings.length, 1),
    })
  } catch (err: any) {
    const totalDuration = Date.now() - startTime
    debugLog.error(SRC, 'GENERATE FAILED', {
      documentId,
      title: typedDoc.title,
      error: err.message,
      stack: err.stack?.split('\n').slice(0, 5).join('\n'),
      totalDurationMs: totalDuration,
    })
    console.error(`Failed to generate policy ${typedDoc.title}:`, err.message)
    return NextResponse.json({ error: err.message }, { status: 500 })
  }
}
