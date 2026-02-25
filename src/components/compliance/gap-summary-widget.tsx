'use client'

import { useState, useEffect } from 'react'
import Link from 'next/link'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { AlertTriangle, ArrowRight, CheckCircle, Clock, XCircle } from 'lucide-react'

interface GapSummary {
  total_gaps: number
  by_severity: Record<string, number>
  by_status: Record<string, number>
  remediation_items: number
  remediation_by_status: Record<string, number>
}

export function GapSummaryWidget() {
  const [summary, setSummary] = useState<GapSummary | null>(null)

  useEffect(() => {
    fetch('/api/v1/compliance/gaps/summary')
      .then(res => res.ok ? res.json() : null)
      .then(data => {
        if (data?.data) setSummary(data.data)
      })
      .catch(() => {})
  }, [])

  if (!summary || summary.total_gaps === 0) return null

  const openGaps = summary.by_status?.open || 0
  const criticalGaps = summary.by_severity?.critical || 0
  const highGaps = summary.by_severity?.high || 0
  const resolvedGaps = summary.by_status?.resolved || 0
  const pendingRemediation = summary.remediation_by_status?.pending || 0
  const inProgressRemediation = summary.remediation_by_status?.in_progress || 0

  return (
    <Link href="/compliance/gaps" className="block">
      <Card className="hover:shadow-md transition-shadow cursor-pointer">
        <CardHeader className="pb-2">
          <CardTitle className="text-sm font-medium text-muted-foreground flex items-center gap-2">
            <AlertTriangle className="h-4 w-4" />
            Gap Analysis
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-2 gap-4">
            <div>
              <div className="text-2xl font-bold">{openGaps}</div>
              <p className="text-xs text-muted-foreground">Open gaps</p>
            </div>
            <div>
              <div className="flex items-center gap-2">
                {criticalGaps > 0 && (
                  <Badge variant="destructive" className="text-xs">
                    {criticalGaps} critical
                  </Badge>
                )}
                {highGaps > 0 && (
                  <Badge variant="secondary" className="text-xs bg-orange-500/10 text-orange-600">
                    {highGaps} high
                  </Badge>
                )}
              </div>
            </div>
          </div>

          <div className="flex items-center gap-4 mt-3 pt-3 border-t text-xs text-muted-foreground">
            <span className="flex items-center gap-1">
              <Clock className="h-3 w-3" />
              {pendingRemediation + inProgressRemediation} remediation items
            </span>
            <span className="flex items-center gap-1">
              <CheckCircle className="h-3 w-3" />
              {resolvedGaps} resolved
            </span>
            <ArrowRight className="h-3 w-3 ml-auto" />
          </div>
        </CardContent>
      </Card>
    </Link>
  )
}
