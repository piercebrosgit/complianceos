'use client'

import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'

interface GapFiltersProps {
  frameworks: string[]
  selectedFramework: string
  onFrameworkChange: (value: string) => void
  selectedSeverity: string
  onSeverityChange: (value: string) => void
  selectedSource: string
  onSourceChange: (value: string) => void
  selectedStatus: string
  onStatusChange: (value: string) => void
  onClearFilters: () => void
}

export function GapFilters({
  frameworks,
  selectedFramework,
  onFrameworkChange,
  selectedSeverity,
  onSeverityChange,
  selectedSource,
  onSourceChange,
  selectedStatus,
  onStatusChange,
  onClearFilters,
}: GapFiltersProps) {
  const hasFilters =
    selectedFramework !== 'all' ||
    selectedSeverity !== 'all' ||
    selectedSource !== 'all' ||
    selectedStatus !== 'all'

  return (
    <div className="flex flex-wrap items-center gap-3">
      <Select value={selectedFramework} onValueChange={onFrameworkChange}>
        <SelectTrigger className="w-[160px]">
          <SelectValue placeholder="Framework" />
        </SelectTrigger>
        <SelectContent>
          <SelectItem value="all">All Frameworks</SelectItem>
          {frameworks.map(fw => (
            <SelectItem key={fw} value={fw}>
              {fw}
            </SelectItem>
          ))}
        </SelectContent>
      </Select>

      <Select value={selectedSeverity} onValueChange={onSeverityChange}>
        <SelectTrigger className="w-[130px]">
          <SelectValue placeholder="Severity" />
        </SelectTrigger>
        <SelectContent>
          <SelectItem value="all">All Severity</SelectItem>
          <SelectItem value="critical">Critical</SelectItem>
          <SelectItem value="high">High</SelectItem>
          <SelectItem value="medium">Medium</SelectItem>
          <SelectItem value="low">Low</SelectItem>
        </SelectContent>
      </Select>

      <Select value={selectedSource} onValueChange={onSourceChange}>
        <SelectTrigger className="w-[160px]">
          <SelectValue placeholder="Source" />
        </SelectTrigger>
        <SelectContent>
          <SelectItem value="all">All Sources</SelectItem>
          <SelectItem value="policy_mapping">Policy Mapping</SelectItem>
          <SelectItem value="control_assessment">Control Assessment</SelectItem>
          <SelectItem value="document_analysis">Document Analysis</SelectItem>
        </SelectContent>
      </Select>

      <Select value={selectedStatus} onValueChange={onStatusChange}>
        <SelectTrigger className="w-[130px]">
          <SelectValue placeholder="Status" />
        </SelectTrigger>
        <SelectContent>
          <SelectItem value="all">All Status</SelectItem>
          <SelectItem value="open">Open</SelectItem>
          <SelectItem value="in_progress">In Progress</SelectItem>
          <SelectItem value="resolved">Resolved</SelectItem>
          <SelectItem value="dismissed">Dismissed</SelectItem>
        </SelectContent>
      </Select>

      {hasFilters && (
        <Button variant="ghost" size="sm" onClick={onClearFilters}>
          Clear
        </Button>
      )}
    </div>
  )
}
