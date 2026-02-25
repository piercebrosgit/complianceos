'use client'

import { Badge } from '@/components/ui/badge'
import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
} from '@/components/ui/accordion'
import { AlertTriangle, FileCheck, Wrench } from 'lucide-react'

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

interface GapAnalysisPanelProps {
  gaps: Gap[]
  groupBy: 'framework' | 'severity'
}

const severityColors: Record<string, string> = {
  critical: 'bg-red-500/10 text-red-600 dark:text-red-400 border-red-500/30',
  high: 'bg-orange-500/10 text-orange-600 dark:text-orange-400 border-orange-500/30',
  medium: 'bg-yellow-500/10 text-yellow-600 dark:text-yellow-400 border-yellow-500/30',
  low: 'bg-green-500/10 text-green-600 dark:text-green-400 border-green-500/30',
}

const severityBorder: Record<string, string> = {
  critical: 'border-l-red-500',
  high: 'border-l-orange-500',
  medium: 'border-l-yellow-500',
  low: 'border-l-green-500',
}

const sourceLabels: Record<string, string> = {
  policy_mapping: 'Policy Gap',
  control_assessment: 'Control Gap',
  document_analysis: 'Document Finding',
}

const gapTypeLabels: Record<string, string> = {
  missing_policy: 'Missing Policy',
  inadequate_policy: 'Inadequate Policy',
  missing_control: 'Missing Control',
  missing_process: 'Missing Process',
  document_finding: 'Document Finding',
}

const actionLabels: Record<string, string> = {
  create_policy: 'Create Policy',
  update_policy: 'Update Policy',
  implement_control: 'Implement Control',
  update_process: 'Update Process',
}

export function GapAnalysisPanel({ gaps, groupBy }: GapAnalysisPanelProps) {
  const grouped = new Map<string, Gap[]>()
  for (const gap of gaps) {
    const key = groupBy === 'framework' ? gap.framework : gap.severity
    if (!grouped.has(key)) grouped.set(key, [])
    grouped.get(key)!.push(gap)
  }

  const entries = [...grouped.entries()]
  if (groupBy === 'severity') {
    const order = ['critical', 'high', 'medium', 'low']
    entries.sort((a, b) => order.indexOf(a[0]) - order.indexOf(b[0]))
  } else {
    entries.sort((a, b) => a[0].localeCompare(b[0]))
  }

  if (gaps.length === 0) {
    return (
      <div className="text-center py-12 text-muted-foreground">
        <p className="text-lg font-medium">No gaps found</p>
        <p className="text-sm mt-1">
          Run a gap analysis to identify compliance gaps.
        </p>
      </div>
    )
  }

  return (
    <Accordion type="multiple" defaultValue={entries.map(e => e[0])} className="space-y-2">
      {entries.map(([group, groupGaps]) => {
        const critCount = groupGaps.filter(g => g.severity === 'critical').length
        const highCount = groupGaps.filter(g => g.severity === 'high').length

        return (
          <AccordionItem key={group} value={group} className="border rounded-lg px-4">
            <AccordionTrigger className="py-3 hover:no-underline">
              <div className="flex items-center gap-2">
                <span className="font-semibold">{group}</span>
                <Badge variant="secondary" className="text-xs">
                  {groupGaps.length} gap{groupGaps.length !== 1 ? 's' : ''}
                </Badge>
                {critCount > 0 && (
                  <Badge variant="outline" className={`text-[10px] ${severityColors.critical}`}>
                    {critCount} critical
                  </Badge>
                )}
                {highCount > 0 && (
                  <Badge variant="outline" className={`text-[10px] ${severityColors.high}`}>
                    {highCount} high
                  </Badge>
                )}
              </div>
            </AccordionTrigger>
            <AccordionContent>
              <div className="space-y-3 pb-2">
                {groupGaps.map(gap => (
                  <div
                    key={gap.id}
                    className={`rounded-md border border-l-4 ${severityBorder[gap.severity] || 'border-l-muted'} p-4 space-y-3`}
                  >
                    {/* Header: severity + control ref + title */}
                    <div className="flex items-start gap-2">
                      <Badge
                        variant="outline"
                        className={`text-[10px] shrink-0 ${severityColors[gap.severity] || ''}`}
                      >
                        {gap.severity}
                      </Badge>
                      <Badge variant="outline" className="text-[10px] shrink-0">
                        {gap.control_ref}
                      </Badge>
                      <p className="text-sm font-semibold leading-tight flex-1">
                        {gap.requirement_title}
                      </p>
                    </div>

                    {/* What: description */}
                    {gap.description && (
                      <p className="text-sm text-muted-foreground">
                        {gap.description}
                      </p>
                    )}

                    {/* Why: reason */}
                    {gap.reason && (
                      <div className="flex gap-2 text-sm bg-muted/50 rounded-md p-2.5">
                        <AlertTriangle className="h-4 w-4 shrink-0 text-orange-500 mt-0.5" />
                        <div>
                          <span className="font-medium text-foreground">Why this is a gap: </span>
                          <span className="text-muted-foreground">{gap.reason}</span>
                        </div>
                      </div>
                    )}

                    {/* How to fix: remediation */}
                    {gap.remediation && (
                      <div className="flex gap-2 text-sm bg-blue-500/5 rounded-md p-2.5">
                        <Wrench className="h-4 w-4 shrink-0 text-blue-500 mt-0.5" />
                        <div>
                          <span className="font-medium text-foreground">How to fix: </span>
                          <span className="text-muted-foreground">{gap.remediation}</span>
                        </div>
                      </div>
                    )}

                    {/* Draft policy notice — only show when no active policy covers this domain */}
                    {gap.draft_policies && gap.draft_policies.length > 0 && gap.gap_type !== 'inadequate_policy' && (
                      <div className="flex gap-2 text-sm bg-green-500/5 border border-green-500/20 rounded-md p-2.5">
                        <FileCheck className="h-4 w-4 shrink-0 text-green-600 dark:text-green-400 mt-0.5" />
                        <span className="text-green-700 dark:text-green-300">
                          A draft policy &ldquo;{gap.draft_policies[0].title}&rdquo; exists that would cover this. Review and activate it to resolve this gap.
                        </span>
                      </div>
                    )}

                    {/* Tags row */}
                    <div className="flex flex-wrap gap-1.5">
                      <Badge variant="secondary" className="text-[10px]">
                        {sourceLabels[gap.source] || gap.source}
                      </Badge>
                      <Badge variant="secondary" className="text-[10px]">
                        {gapTypeLabels[gap.gap_type] || gap.gap_type}
                      </Badge>
                      <Badge variant="outline" className="text-[10px]">
                        {actionLabels[gap.suggested_action] || gap.suggested_action}
                      </Badge>
                      {gap.suggested_policy_domain && (
                        <Badge variant="outline" className="text-[10px]">
                          {gap.suggested_policy_domain.replace(/_/g, ' ')}
                        </Badge>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            </AccordionContent>
          </AccordionItem>
        )
      })}
    </Accordion>
  )
}
