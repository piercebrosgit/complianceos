/**
 * Batch Document Analyzer
 *
 * Post-onboarding, analyzes all uploaded documents against selected frameworks:
 * - Contracts: Missing DPA clauses, inadequate SLAs, security requirement gaps
 * - Policies: Missing sections vs framework requirements, weak language
 * - Questionnaires: "No" answers indicating non-compliance
 * - Audit reports: Unresolved findings
 *
 * Each finding becomes a document_analysis_finding and feeds into the gap analyzer.
 */

import { createAdminClient } from '@/lib/supabase/admin'
import { getModelConfig, callOpenRouter } from './models'

const DEFAULT_ORG_ID = '00000000-0000-0000-0000-000000000001'

interface AnalysisFinding {
  finding_type: string
  severity: 'critical' | 'high' | 'medium' | 'low'
  framework: string
  control_ref: string | null
  description: string
  excerpt: string | null
  recommendation: string | null
}

/**
 * Run batch analysis on a set of documents.
 */
export async function runBatchDocumentAnalysis(documentIds: string[]): Promise<{
  job_id: string
  total_documents: number
  total_findings: number
}> {
  const supabase = createAdminClient()

  // Create batch job record
  const { data: job }: any = await supabase
    .from('batch_analysis_jobs' as any)
    .insert({
      org_id: DEFAULT_ORG_ID,
      status: 'running',
      total_documents: documentIds.length,
      completed_documents: 0,
      total_findings: 0,
      started_at: new Date().toISOString(),
    })
    .select('id')
    .single()

  const jobId = job?.id || crypto.randomUUID()

  // Get org frameworks for context
  const { data: org }: any = await supabase
    .from('organizations' as any)
    .select('onboarding_profile')
    .eq('id', DEFAULT_ORG_ID)
    .single()

  const frameworks = org?.onboarding_profile?.frameworks || []
  let totalFindings = 0

  for (let i = 0; i < documentIds.length; i++) {
    const docId = documentIds[i]

    try {
      const findings = await analyzeDocument(supabase, docId, frameworks)

      // Persist findings
      if (findings.length > 0) {
        const rows = findings.map(f => ({
          org_id: DEFAULT_ORG_ID,
          document_id: docId,
          finding_type: f.finding_type,
          severity: f.severity,
          framework: f.framework,
          control_ref: f.control_ref,
          description: f.description,
          excerpt: f.excerpt,
          recommendation: f.recommendation,
          status: 'open',
        }))

        await supabase
          .from('document_analysis_findings' as any)
          .insert(rows)

        totalFindings += findings.length
      }

      // Update job progress
      await supabase
        .from('batch_analysis_jobs' as any)
        .update({
          completed_documents: i + 1,
          total_findings: totalFindings,
        })
        .eq('id', jobId)
    } catch (err) {
      console.error(`Failed to analyze document ${docId}:`, err)
    }
  }

  // Mark job complete
  await supabase
    .from('batch_analysis_jobs' as any)
    .update({
      status: 'completed',
      completed_documents: documentIds.length,
      total_findings: totalFindings,
      completed_at: new Date().toISOString(),
    })
    .eq('id', jobId)

  return {
    job_id: jobId,
    total_documents: documentIds.length,
    total_findings: totalFindings,
  }
}

/**
 * Analyze a single document against frameworks.
 */
async function analyzeDocument(
  supabase: ReturnType<typeof createAdminClient>,
  documentId: string,
  frameworks: string[]
): Promise<AnalysisFinding[]> {
  // Fetch document content
  const { data: doc }: any = await supabase
    .from('documents' as any)
    .select('id, title, document_type, content')
    .eq('id', documentId)
    .single()

  if (!doc) return []

  // Also try to get section content via active_version_id
  let content = doc.content || ''
  if (!content) {
    const { data: sections }: any = await supabase
      .from('document_sections' as any)
      .select('title, order_index, active_version_id')
      .eq('document_id', documentId)
      .order('order_index', { ascending: true })

    if (sections && sections.length > 0) {
      // Batch-fetch active version content
      const activeVersionIds = sections
        .map((s: any) => s.active_version_id)
        .filter(Boolean) as string[]

      const versionMap = new Map<string, string>()
      if (activeVersionIds.length > 0) {
        const { data: versions }: any = await supabase
          .from('section_versions' as any)
          .select('id, content')
          .in('id', activeVersionIds)

        for (const v of versions || []) {
          versionMap.set(v.id, v.content || '')
        }
      }

      content = sections
        .map((s: any) => {
          const verContent = s.active_version_id
            ? (versionMap.get(s.active_version_id) || '')
            : ''
          return `## ${s.title}\n${verContent}`
        })
        .join('\n\n')
    }
  }

  if (!content || content.length < 50) return []

  // Build analysis prompt based on document type
  const docType = doc.document_type || 'document'
  const frameworkList = frameworks.join(', ')

  const prompt = buildAnalysisPrompt(docType, frameworkList, doc.title, content)

  try {
    const modelConfig = await getModelConfig('gap_analysis')
    const response = await callOpenRouter(modelConfig.model_id, prompt, {
      temperature: modelConfig.temperature,
      maxTokens: modelConfig.max_tokens,
    })
    return parseFindings(response, frameworks[0] || 'general')
  } catch {
    return []
  }
}

function buildAnalysisPrompt(
  docType: string,
  frameworks: string,
  title: string,
  content: string
): string {
  const truncated = content.slice(0, 8000)

  const typeGuidance: Record<string, string> = {
    contract: `Analyze this contract for:
- Missing Data Processing Agreement (DPA) clauses
- Inadequate SLA definitions
- Missing security requirements
- Missing liability and indemnification provisions
- Missing breach notification requirements`,
    policy: `Analyze this policy for:
- Missing sections required by ${frameworks}
- Weak or vague language that wouldn't satisfy auditors
- Missing controls or procedures
- Gaps vs framework requirements`,
    questionnaire: `Analyze these questionnaire responses for:
- "No" answers indicating non-compliance
- Missing or incomplete responses
- Areas where answers indicate control gaps`,
    report: `Analyze this audit/assessment report for:
- Unresolved findings or observations
- Non-conformities
- Improvement opportunities
- Missing corrective actions`,
  }

  const guidance = typeGuidance[docType] || typeGuidance.policy

  return `You are a GRC compliance analyst. Analyze the following ${docType} titled "${title}" against the frameworks: ${frameworks}.

${guidance}

Return findings as a JSON array. Each finding must have:
- finding_type: "missing_clause" | "weak_language" | "missing_control" | "non_compliance" | "unresolved_finding"
- severity: "critical" | "high" | "medium" | "low"
- framework: the most relevant framework
- control_ref: specific control reference if applicable, or null
- description: what the issue is
- excerpt: relevant text excerpt from the document, or null
- recommendation: specific action to remediate

Return ONLY a valid JSON array, no other text. If no findings, return [].

DOCUMENT CONTENT:
${truncated}`
}

function parseFindings(response: string, defaultFramework: string): AnalysisFinding[] {
  try {
    // Extract JSON array from response
    const match = response.match(/\[[\s\S]*\]/)
    if (!match) return []

    const parsed = JSON.parse(match[0])
    if (!Array.isArray(parsed)) return []

    return parsed
      .filter((f: any) => f.description)
      .map((f: any) => ({
        finding_type: f.finding_type || 'missing_control',
        severity: ['critical', 'high', 'medium', 'low'].includes(f.severity)
          ? f.severity
          : 'medium',
        framework: f.framework || defaultFramework,
        control_ref: f.control_ref || null,
        description: f.description,
        excerpt: f.excerpt || null,
        recommendation: f.recommendation || null,
      }))
  } catch {
    return []
  }
}
