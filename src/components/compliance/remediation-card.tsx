'use client'

import Link from 'next/link'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Card, CardContent } from '@/components/ui/card'
import {
  FileText,
  PenLine,
  Wrench,
  Eye,
  GripVertical,
  ArrowRight,
} from 'lucide-react'

interface RemediationCardProps {
  item: {
    id: string
    title: string
    description: string
    action_type: string
    target_policy_domain: string | null
    target_policy_id: string | null
    gap_ids: string[]
    priority: string
    effort_estimate: string
    frameworks_addressed: string[]
    status: string
  }
  onStatusChange: (id: string, status: string) => void
  onCreatePolicy?: (domain: string) => void
}

const priorityColors: Record<string, string> = {
  critical: 'bg-red-500/10 text-red-600 dark:text-red-400 border-red-500/20',
  high: 'bg-orange-500/10 text-orange-600 dark:text-orange-400 border-orange-500/20',
  medium: 'bg-yellow-500/10 text-yellow-600 dark:text-yellow-400 border-yellow-500/20',
  low: 'bg-green-500/10 text-green-600 dark:text-green-400 border-green-500/20',
}

const effortLabels: Record<string, string> = {
  low: 'Low effort',
  medium: 'Med effort',
  high: 'High effort',
}

const actionIcons: Record<string, typeof FileText> = {
  create_policy: FileText,
  update_policy: PenLine,
  implement_control: Wrench,
  review_document: Eye,
}

export function RemediationCard({ item, onStatusChange, onCreatePolicy }: RemediationCardProps) {
  const Icon = actionIcons[item.action_type] || Wrench

  const getActionHref = () => {
    if (item.action_type === 'update_policy' && item.target_policy_id) {
      return `/editor?doc=${item.target_policy_id}&remediation_id=${item.id}`
    }
    return null
  }

  const actionHref = getActionHref()
  const canCreatePolicy = item.action_type === 'create_policy' && item.target_policy_domain && onCreatePolicy

  return (
    <Card className="group hover:shadow-md transition-shadow">
      <CardContent className="p-3 space-y-2">
        <div className="flex items-start gap-2">
          <GripVertical className="h-4 w-4 text-muted-foreground/40 mt-0.5 shrink-0 cursor-grab" />
          <div className="flex-1 min-w-0">
            <div className="flex items-center gap-1.5 mb-1">
              <Badge
                variant="outline"
                className={`text-[10px] px-1.5 py-0 ${priorityColors[item.priority] || ''}`}
              >
                {item.priority}
              </Badge>
              <Badge variant="secondary" className="text-[10px] px-1.5 py-0">
                {effortLabels[item.effort_estimate] || item.effort_estimate}
              </Badge>
            </div>
            <p className="text-sm font-medium leading-tight line-clamp-2">
              {item.title}
            </p>
            <p className="text-xs text-muted-foreground mt-1 line-clamp-2">
              {item.description}
            </p>
          </div>
          <Icon className="h-4 w-4 text-muted-foreground shrink-0 mt-0.5" />
        </div>

        {/* Frameworks */}
        {item.frameworks_addressed.length > 0 && (
          <div className="flex flex-wrap gap-1">
            {item.frameworks_addressed.map(fw => (
              <Badge key={fw} variant="outline" className="text-[10px]">
                {fw}
              </Badge>
            ))}
          </div>
        )}

        {/* Gaps count */}
        <div className="text-xs text-muted-foreground">
          {item.gap_ids.length} gap{item.gap_ids.length !== 1 ? 's' : ''}
        </div>

        {/* Action button */}
        {actionHref && item.status !== 'completed' && item.status !== 'dismissed' && (
          <Link href={actionHref}>
            <Button variant="outline" size="sm" className="w-full gap-1.5 text-xs">
              Edit Policy
              <ArrowRight className="h-3 w-3" />
            </Button>
          </Link>
        )}
        {canCreatePolicy && item.status !== 'completed' && item.status !== 'dismissed' && (
          <Button
            variant="outline"
            size="sm"
            className="w-full gap-1.5 text-xs"
            onClick={() => onCreatePolicy!(item.target_policy_domain!)}
          >
            Create Policy
            <ArrowRight className="h-3 w-3" />
          </Button>
        )}

        {/* Status transitions */}
        {item.status === 'pending' && (
          <Button
            variant="ghost"
            size="sm"
            className="w-full text-xs"
            onClick={() => onStatusChange(item.id, 'in_progress')}
          >
            Start Working
          </Button>
        )}
        {item.status === 'in_progress' && (
          <div className="flex gap-1.5">
            <Button
              variant="ghost"
              size="sm"
              className="flex-1 text-xs"
              onClick={() => onStatusChange(item.id, 'completed')}
            >
              Complete
            </Button>
            <Button
              variant="ghost"
              size="sm"
              className="flex-1 text-xs text-muted-foreground"
              onClick={() => onStatusChange(item.id, 'dismissed')}
            >
              Dismiss
            </Button>
          </div>
        )}
      </CardContent>
    </Card>
  )
}
