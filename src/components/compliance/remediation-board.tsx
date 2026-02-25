'use client'

import { useMemo } from 'react'
import { RemediationCard } from './remediation-card'

interface RemediationItem {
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

interface RemediationBoardProps {
  items: RemediationItem[]
  onStatusChange: (id: string, status: string) => void
  onCreatePolicy?: (domain: string) => void
}

const COLUMNS = [
  { key: 'pending', label: 'Pending', color: 'border-t-yellow-500' },
  { key: 'in_progress', label: 'In Progress', color: 'border-t-blue-500' },
  { key: 'completed', label: 'Completed', color: 'border-t-green-500' },
  { key: 'dismissed', label: 'Dismissed', color: 'border-t-muted-foreground/50' },
]

const priorityOrder: Record<string, number> = {
  critical: 0,
  high: 1,
  medium: 2,
  low: 3,
}

export function RemediationBoard({ items, onStatusChange, onCreatePolicy }: RemediationBoardProps) {
  const columns = useMemo(() => {
    const grouped: Record<string, RemediationItem[]> = {}
    for (const col of COLUMNS) {
      grouped[col.key] = items
        .filter(i => i.status === col.key)
        .sort((a, b) => (priorityOrder[a.priority] ?? 5) - (priorityOrder[b.priority] ?? 5))
    }
    return grouped
  }, [items])

  return (
    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
      {COLUMNS.map(col => (
        <div key={col.key} className="space-y-3">
          <div
            className={`border-t-2 ${col.color} rounded-t-sm pt-2 flex items-center justify-between`}
          >
            <h3 className="text-sm font-semibold">{col.label}</h3>
            <span className="text-xs text-muted-foreground">
              {columns[col.key]?.length || 0}
            </span>
          </div>
          <div className="space-y-2 min-h-[200px]">
            {(columns[col.key] || []).map(item => (
              <RemediationCard
                key={item.id}
                item={item}
                onStatusChange={onStatusChange}
                onCreatePolicy={onCreatePolicy}
              />
            ))}
            {(columns[col.key] || []).length === 0 && (
              <div className="flex items-center justify-center h-[200px] text-xs text-muted-foreground border border-dashed rounded-lg">
                No items
              </div>
            )}
          </div>
        </div>
      ))}
    </div>
  )
}
