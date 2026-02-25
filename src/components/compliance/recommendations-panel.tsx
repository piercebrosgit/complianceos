'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import { Button } from '@/components/ui/button'
import { Card, CardContent } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import {
  CheckCircle,
  Pencil,
  Plus,
  ChevronDown,
  ChevronUp,
  Loader2,
  Sparkles,
} from 'lucide-react'
import type { PolicyRecommendation, RecommendationType } from '@/lib/grc/compliance/recommendation-engine'

interface RecommendationsPanelProps {
  recommendations: PolicyRecommendation[]
  onActivatePolicy: (id: string) => Promise<void>
  onGenerateEdits?: (rec: PolicyRecommendation) => void
  generatingEditId?: string | null
  onCreatePolicy?: (domain: string) => void
}

const typeConfig: Record<RecommendationType, {
  label: string
  accent: string
  border: string
  bg: string
  icon: typeof CheckCircle
}> = {
  activate_draft: {
    label: 'Activate Draft Policies',
    accent: 'text-green-600 dark:text-green-400',
    border: 'border-green-500/30',
    bg: 'bg-green-500/5',
    icon: CheckCircle,
  },
  edit_existing: {
    label: 'Edit Existing Policies',
    accent: 'text-blue-600 dark:text-blue-400',
    border: 'border-blue-500/30',
    bg: 'bg-blue-500/5',
    icon: Pencil,
  },
  create_new: {
    label: 'Create New Policies',
    accent: 'text-amber-600 dark:text-amber-400',
    border: 'border-amber-500/30',
    bg: 'bg-amber-500/5',
    icon: Plus,
  },
}

const priorityColors: Record<string, string> = {
  critical: 'bg-red-500/10 text-red-600 dark:text-red-400 border-red-500/30',
  high: 'bg-orange-500/10 text-orange-600 dark:text-orange-400 border-orange-500/30',
  medium: 'bg-yellow-500/10 text-yellow-600 dark:text-yellow-400 border-yellow-500/30',
  low: 'bg-green-500/10 text-green-600 dark:text-green-400 border-green-500/30',
}

const effortColors: Record<string, string> = {
  low: 'bg-green-500/10 text-green-600 dark:text-green-400',
  medium: 'bg-yellow-500/10 text-yellow-600 dark:text-yellow-400',
  high: 'bg-orange-500/10 text-orange-600 dark:text-orange-400',
}

function RecommendationCard({
  rec,
  onActivate,
  onGenerateEdits,
  generatingEdits,
  onCreatePolicy,
}: {
  rec: PolicyRecommendation
  onActivate: (id: string) => Promise<void>
  onGenerateEdits?: (rec: PolicyRecommendation) => void
  generatingEdits?: boolean
  onCreatePolicy?: (domain: string) => void
}) {
  const router = useRouter()
  const [expanded, setExpanded] = useState(false)
  const [activating, setActivating] = useState(false)
  const config = typeConfig[rec.type]

  const handleActivate = async () => {
    if (!rec.policy_id) return
    setActivating(true)
    try {
      await onActivate(rec.policy_id)
    } finally {
      setActivating(false)
    }
  }

  return (
    <Card className={`${config.border} border`}>
      <CardContent className="p-4 space-y-3">
        {/* Header row */}
        <div className="flex items-start justify-between gap-2">
          <div className="flex-1 min-w-0">
            <div className="flex items-center gap-2 flex-wrap">
              <span className="font-semibold text-sm">{rec.domain_label}</span>
              <Badge variant="outline" className={`text-[10px] ${priorityColors[rec.priority] || ''}`}>
                {rec.priority}
              </Badge>
              <Badge variant="outline" className={`text-[10px] ${effortColors[rec.effort] || ''}`}>
                {rec.effort} effort
              </Badge>
            </div>
            <p className="text-xs text-muted-foreground mt-1">
              {rec.gap_count} gap{rec.gap_count !== 1 ? 's' : ''} resolved across {rec.frameworks.join(', ')}
            </p>
          </div>
        </div>

        {/* Description */}
        <p className="text-sm text-muted-foreground">{rec.description}</p>

        {/* Expandable requirements */}
        {rec.uncovered_requirements.length > 0 && (
          <div>
            <button
              onClick={() => setExpanded(!expanded)}
              className="flex items-center gap-1 text-xs text-muted-foreground hover:text-foreground transition-colors"
            >
              {expanded ? <ChevronUp className="h-3 w-3" /> : <ChevronDown className="h-3 w-3" />}
              {rec.uncovered_requirements.length} uncovered requirement{rec.uncovered_requirements.length !== 1 ? 's' : ''}
            </button>
            {expanded && (
              <div className="mt-2 space-y-1 pl-4 border-l-2 border-muted">
                {rec.uncovered_requirements.map((req, i) => (
                  <div key={i} className="text-xs text-muted-foreground">
                    <span className="font-mono">{req.control_id}</span>
                    {' — '}
                    {req.title}
                    <span className="text-muted-foreground/60 ml-1">({req.framework})</span>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        {/* Action button */}
        <div className="flex gap-2">
          {rec.type === 'activate_draft' && rec.policy_id && (
            <Button
              size="sm"
              className="bg-green-600 hover:bg-green-700 text-white"
              onClick={handleActivate}
              disabled={activating}
            >
              {activating ? (
                <Loader2 className="h-3.5 w-3.5 mr-1.5 animate-spin" />
              ) : (
                <CheckCircle className="h-3.5 w-3.5 mr-1.5" />
              )}
              {activating ? 'Activating...' : 'Activate Policy'}
            </Button>
          )}
          {rec.type === 'edit_existing' && rec.policy_id && (
            <>
              {onGenerateEdits && (
                <Button
                  size="sm"
                  variant="default"
                  onClick={() => onGenerateEdits(rec)}
                  disabled={generatingEdits}
                >
                  {generatingEdits ? (
                    <Loader2 className="h-3.5 w-3.5 mr-1.5 animate-spin" />
                  ) : (
                    <Sparkles className="h-3.5 w-3.5 mr-1.5" />
                  )}
                  {generatingEdits ? 'Generating...' : 'Generate Edits'}
                </Button>
              )}
              <Button
                size="sm"
                variant="outline"
                onClick={() => router.push(`/editor?doc=${rec.policy_id}`)}
              >
                <Pencil className="h-3.5 w-3.5 mr-1.5" />
                Review &amp; Edit
              </Button>
            </>
          )}
          {rec.type === 'create_new' && onCreatePolicy && (
            <Button
              size="sm"
              variant="outline"
              onClick={() => onCreatePolicy(rec.domain)}
            >
              <Plus className="h-3.5 w-3.5 mr-1.5" />
              Create Policy
            </Button>
          )}
        </div>
      </CardContent>
    </Card>
  )
}

export function RecommendationsPanel({
  recommendations,
  onActivatePolicy,
  onGenerateEdits,
  generatingEditId,
  onCreatePolicy,
}: RecommendationsPanelProps) {
  if (recommendations.length === 0) {
    return (
      <div className="text-center py-12 text-muted-foreground">
        <p className="text-lg font-medium">No recommendations</p>
        <p className="text-sm mt-1">
          Run a gap analysis to generate policy recommendations.
        </p>
      </div>
    )
  }

  const sections: { type: RecommendationType; items: PolicyRecommendation[] }[] = [
    { type: 'activate_draft', items: recommendations.filter(r => r.type === 'activate_draft') },
    { type: 'edit_existing', items: recommendations.filter(r => r.type === 'edit_existing') },
    { type: 'create_new', items: recommendations.filter(r => r.type === 'create_new') },
  ]

  return (
    <div className="space-y-6">
      {sections.map(({ type, items }) => {
        if (items.length === 0) return null
        const config = typeConfig[type]
        const Icon = config.icon

        return (
          <div key={type} className="space-y-3">
            <div className="flex items-center gap-2">
              <Icon className={`h-4 w-4 ${config.accent}`} />
              <h3 className={`font-semibold text-sm ${config.accent}`}>
                {config.label}
              </h3>
              <Badge variant="secondary" className="text-[10px]">
                {items.length}
              </Badge>
            </div>
            <div className="grid gap-3 grid-cols-1 lg:grid-cols-2">
              {items.map(rec => (
                <RecommendationCard
                  key={rec.id}
                  rec={rec}
                  onActivate={onActivatePolicy}
                  onGenerateEdits={onGenerateEdits}
                  generatingEdits={generatingEditId === rec.id}
                  onCreatePolicy={onCreatePolicy}
                />
              ))}
            </div>
          </div>
        )
      })}
    </div>
  )
}
