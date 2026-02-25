'use client'

import { useState, useEffect, useCallback, useMemo } from 'react'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { Progress } from '@/components/ui/progress'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { toast } from 'sonner'
import {
  RefreshCw,
  Loader2,
  Lightbulb,
  List,
} from 'lucide-react'
import { GapAnalysisPanel } from '@/components/compliance/gap-analysis-panel'
import { GapFilters } from '@/components/compliance/gap-filters'
import { RecommendationsPanel } from '@/components/compliance/recommendations-panel'
import { EditPreviewPanel } from '@/components/compliance/edit-preview-panel'
import { CreatePolicyDialog } from '@/components/compliance/create-policy-dialog'
import type { PolicyRecommendation } from '@/lib/grc/compliance/recommendation-engine'
import type { SectionEdit } from '@/lib/grc/ai/generate-policy-edits'

interface Gap {
  id: string
  gap_type: string
  severity: string
  framework: string
  control_ref: string
  requirement_title: string
  description: string
  reason?: string
  remediation?: string
  source: string
  suggested_action: string
  suggested_policy_domain: string | null
  draft_policies?: Array<{ id: string; title: string }> | null
  status: string
}

interface BatchJob {
  id: string
  status: string
  total_documents: number
  completed_documents: number
  total_findings: number
}

export default function GapAnalysisPage() {
  const [gaps, setGaps] = useState<Gap[]>([])
  const [recommendations, setRecommendations] = useState<PolicyRecommendation[]>([])
  const [loading, setLoading] = useState(true)
  const [analyzing, setAnalyzing] = useState(false)
  const [batchJob, setBatchJob] = useState<BatchJob | null>(null)

  // Edit preview state
  const [editPreviewOpen, setEditPreviewOpen] = useState(false)
  const [editPreviewEdits, setEditPreviewEdits] = useState<SectionEdit[]>([])
  const [editPreviewSummary, setEditPreviewSummary] = useState('')
  const [editPreviewDocId, setEditPreviewDocId] = useState('')
  const [editPreviewDocTitle, setEditPreviewDocTitle] = useState('')
  const [generatingEdits, setGeneratingEdits] = useState<string | null>(null)

  // Create policy dialog state
  const [createPolicyOpen, setCreatePolicyOpen] = useState(false)
  const [createPolicyDomain, setCreatePolicyDomain] = useState<string | undefined>()

  // Filters
  const [framework, setFramework] = useState('all')
  const [severity, setSeverity] = useState('all')
  const [source, setSource] = useState('all')
  const [status, setStatus] = useState('all')
  const [groupBy, setGroupBy] = useState<'framework' | 'severity'>('framework')

  const fetchData = useCallback(async () => {
    setLoading(true)

    const controller = new AbortController()
    const timeout = setTimeout(() => controller.abort(), 30_000)

    try {
      const [gapRes, recRes] = await Promise.all([
        fetch('/api/v1/compliance/gaps?enhanced=true', { signal: controller.signal }),
        fetch('/api/v1/compliance/gaps/recommendations', { signal: controller.signal }),
      ])
      if (gapRes.ok) {
        const data = await gapRes.json()
        setGaps(data.data?.gaps || [])
      }
      if (recRes.ok) {
        const recData = await recRes.json()
        setRecommendations(recData.data?.recommendations || [])
      }
    } catch {
      // fallback to empty — table may not exist yet
    }

    // Check for batch analysis job
    try {
      const batchRes = await fetch('/api/v1/compliance/analyze-batch/status', {
        signal: controller.signal,
      })
      if (batchRes.ok) {
        const batchData = await batchRes.json()
        if (batchData.data && batchData.data.status === 'running') {
          setBatchJob(batchData.data)
        } else {
          setBatchJob(null)
        }
      }
    } catch {
      // non-blocking
    }

    clearTimeout(timeout)
    setLoading(false)
  }, [])

  useEffect(() => {
    fetchData()
  }, [fetchData])

  // Poll for batch job progress (with error limit to prevent infinite polling)
  useEffect(() => {
    if (!batchJob || batchJob.status !== 'running') return
    let errorCount = 0
    const interval = setInterval(async () => {
      try {
        const controller = new AbortController()
        const timeout = setTimeout(() => controller.abort(), 8_000)
        const res = await fetch(
          `/api/v1/compliance/analyze-batch/status?job_id=${batchJob.id}`,
          { signal: controller.signal }
        )
        clearTimeout(timeout)
        if (res.ok) {
          errorCount = 0
          const data = await res.json()
          if (data.data) {
            setBatchJob(data.data)
            if (data.data.status === 'completed') {
              toast.success(`Analysis complete: ${data.data.total_findings} findings`)
              fetchData()
            }
          }
        } else {
          errorCount++
        }
      } catch {
        errorCount++
      }
      // Stop polling after 3 consecutive errors
      if (errorCount >= 3) {
        setBatchJob(null)
        clearInterval(interval)
      }
    }, 3000)
    return () => clearInterval(interval)
  }, [batchJob, fetchData])

  const runAnalysis = async () => {
    setAnalyzing(true)
    try {
      const res = await fetch('/api/v1/compliance/gaps/analyze', { method: 'POST' })
      if (res.ok) {
        const data = await res.json()
        const diag = data.data?.diagnostics
        const mappingInfo = diag?.mapping_result
          ? ` | Policies mapped: ${diag.mapping_result.policies_processed}, mappings created: ${diag.mapping_result.total_created}`
          : ''
        const mappingErr = diag?.mapping_error
          ? ` | Mapping error: ${diag.mapping_error}`
          : ''
        toast.success(`Analysis complete: ${data.data.total_gaps} gaps found${mappingInfo}${mappingErr}`)
        fetchData()
      } else {
        const errData = await res.json().catch(() => null)
        toast.error(`Analysis failed: ${errData?.error || res.statusText}`)
      }
    } catch {
      toast.error('Analysis failed')
    } finally {
      setAnalyzing(false)
    }
  }

  const handleActivatePolicy = async (policyId: string) => {
    try {
      const res = await fetch(`/api/v1/documents/${policyId}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ status: 'complete' }),
      })
      if (res.ok) {
        toast.success('Policy activated — gaps will resolve on refresh')
        fetchData()
      } else {
        toast.error('Failed to activate policy')
      }
    } catch {
      toast.error('Failed to activate policy')
    }
  }

  const handleGenerateEdits = async (rec: PolicyRecommendation) => {
    if (!rec.policy_id) return
    setGeneratingEdits(rec.id)
    try {
      const res = await fetch('/api/v1/compliance/gaps/generate-edits', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          documentId: rec.policy_id,
          uncoveredRequirements: rec.uncovered_requirements,
        }),
      })
      if (res.ok) {
        const data = await res.json()
        setEditPreviewEdits(data.data.edits)
        setEditPreviewSummary(data.data.summary)
        setEditPreviewDocId(rec.policy_id)
        setEditPreviewDocTitle(rec.policy_title || rec.domain_label)
        setEditPreviewOpen(true)
      } else {
        toast.error('Failed to generate edits')
      }
    } catch {
      toast.error('Failed to generate edits')
    } finally {
      setGeneratingEdits(null)
    }
  }

  // Apply filters
  const filteredGaps = useMemo(() => {
    return gaps.filter(g => {
      if (framework !== 'all' && g.framework !== framework) return false
      if (severity !== 'all' && g.severity !== severity) return false
      if (source !== 'all' && g.source !== source) return false
      if (status !== 'all' && g.status !== status) return false
      return true
    })
  }, [gaps, framework, severity, source, status])

  const frameworks = useMemo(
    () => [...new Set(gaps.map(g => g.framework))].sort(),
    [gaps]
  )

  // Summary stats
  const openGaps = gaps.filter(g => g.status === 'open').length
  const criticalGaps = gaps.filter(g => g.severity === 'critical').length
  const highGaps = gaps.filter(g => g.severity === 'high').length

  const clearFilters = () => {
    setFramework('all')
    setSeverity('all')
    setSource('all')
    setStatus('all')
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold tracking-tight">Gap Analysis</h1>
          <p className="text-muted-foreground">
            Comprehensive compliance gap analysis and remediation tracking.
          </p>
        </div>
        <Button onClick={runAnalysis} disabled={analyzing}>
          {analyzing ? (
            <Loader2 className="h-4 w-4 mr-2 animate-spin" />
          ) : (
            <RefreshCw className="h-4 w-4 mr-2" />
          )}
          {analyzing ? 'Analyzing...' : 'Run Analysis'}
        </Button>
      </div>

      {/* Batch analysis progress */}
      {batchJob && batchJob.status === 'running' && (
        <Card className="border-blue-500/20 bg-blue-500/5">
          <CardContent className="py-4">
            <div className="flex items-center gap-3">
              <Loader2 className="h-5 w-5 animate-spin text-blue-500" />
              <div className="flex-1">
                <p className="text-sm font-medium">
                  Analyzing uploaded documents...
                </p>
                <p className="text-xs text-muted-foreground">
                  {batchJob.completed_documents}/{batchJob.total_documents} documents processed
                  {batchJob.total_findings > 0 && ` - ${batchJob.total_findings} findings so far`}
                </p>
                <Progress
                  value={
                    batchJob.total_documents > 0
                      ? (batchJob.completed_documents / batchJob.total_documents) * 100
                      : 0
                  }
                  className="h-1.5 mt-2"
                />
              </div>
            </div>
          </CardContent>
        </Card>
      )}

      {/* Summary stats */}
      <div className="grid gap-4 grid-cols-2 md:grid-cols-4">
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium text-muted-foreground">
              Open Gaps
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-3xl font-bold">{loading ? '...' : openGaps}</div>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium text-muted-foreground">
              Critical
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-3xl font-bold text-red-600 dark:text-red-400">
              {loading ? '...' : criticalGaps}
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium text-muted-foreground">
              High
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-3xl font-bold text-orange-600 dark:text-orange-400">
              {loading ? '...' : highGaps}
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium text-muted-foreground">
              Recommendations
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-3xl font-bold text-blue-600 dark:text-blue-400">
              {loading ? '...' : recommendations.length}
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Tabs: Gap List | Remediation Board */}
      <Tabs defaultValue="gaps" className="space-y-4">
        <div className="flex items-center justify-between">
          <TabsList>
            <TabsTrigger value="gaps" className="gap-1.5">
              <List className="h-4 w-4" />
              Gap List
            </TabsTrigger>
            <TabsTrigger value="recommendations" className="gap-1.5">
              <Lightbulb className="h-4 w-4" />
              Recommendations
              {recommendations.length > 0 && (
                <Badge variant="secondary" className="ml-1 text-[10px]">
                  {recommendations.length}
                </Badge>
              )}
            </TabsTrigger>
          </TabsList>
        </div>

        <TabsContent value="gaps" className="space-y-4">
          {/* Filters */}
          <div className="flex items-center justify-between">
            <GapFilters
              frameworks={frameworks}
              selectedFramework={framework}
              onFrameworkChange={setFramework}
              selectedSeverity={severity}
              onSeverityChange={setSeverity}
              selectedSource={source}
              onSourceChange={setSource}
              selectedStatus={status}
              onStatusChange={setStatus}
              onClearFilters={clearFilters}
            />
            <div className="flex gap-1.5">
              <Button
                variant={groupBy === 'framework' ? 'secondary' : 'ghost'}
                size="sm"
                onClick={() => setGroupBy('framework')}
              >
                By Framework
              </Button>
              <Button
                variant={groupBy === 'severity' ? 'secondary' : 'ghost'}
                size="sm"
                onClick={() => setGroupBy('severity')}
              >
                By Severity
              </Button>
            </div>
          </div>

          {loading ? (
            <div className="text-center py-12 text-muted-foreground">
              <Loader2 className="h-6 w-6 animate-spin mx-auto mb-2" />
              Loading gaps...
            </div>
          ) : (
            <GapAnalysisPanel gaps={filteredGaps} groupBy={groupBy} />
          )}
        </TabsContent>

        <TabsContent value="recommendations">
          {loading ? (
            <div className="text-center py-12 text-muted-foreground">
              <Loader2 className="h-6 w-6 animate-spin mx-auto mb-2" />
              Loading recommendations...
            </div>
          ) : (
            <RecommendationsPanel
              recommendations={recommendations}
              onActivatePolicy={handleActivatePolicy}
              onGenerateEdits={handleGenerateEdits}
              generatingEditId={generatingEdits}
              onCreatePolicy={(domain) => {
                setCreatePolicyDomain(domain)
                setCreatePolicyOpen(true)
              }}
            />
          )}
        </TabsContent>
      </Tabs>

      {/* Edit preview dialog */}
      <EditPreviewPanel
        open={editPreviewOpen}
        onOpenChange={setEditPreviewOpen}
        documentId={editPreviewDocId}
        documentTitle={editPreviewDocTitle}
        edits={editPreviewEdits}
        summary={editPreviewSummary}
      />

      {/* Create policy dialog */}
      <CreatePolicyDialog
        open={createPolicyOpen}
        onOpenChange={setCreatePolicyOpen}
        defaultDomain={createPolicyDomain}
      />
    </div>
  )
}
