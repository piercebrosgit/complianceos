'use client';

import { cn } from '@/lib/utils';
import type { PolicyStatus } from '@/types/policy';

const STEPS: { status: PolicyStatus; label: string }[] = [
  { status: 'draft', label: 'Draft' },
  { status: 'in_review', label: 'In Review' },
  { status: 'approved', label: 'Approved' },
  { status: 'published', label: 'Published' },
];

const STATUS_COLORS: Record<PolicyStatus, string> = {
  draft: 'bg-muted-foreground',
  in_review: 'bg-brand',
  approved: 'bg-success',
  published: 'bg-success',
  needs_update: 'bg-warning',
  retired: 'bg-muted-foreground',
};

export function LifecycleBar({ status }: { status: PolicyStatus }) {
  const currentIndex = STEPS.findIndex((s) => s.status === status);
  const isSpecial = status === 'needs_update' || status === 'retired';

  return (
    <div className="flex items-center gap-1">
      {STEPS.map((step, i) => {
        const isActive = !isSpecial && i <= currentIndex;
        const isCurrent = !isSpecial && step.status === status;
        return (
          <div key={step.status} className="flex items-center gap-1 flex-1">
            <div className="flex flex-col items-center flex-1">
              <div
                className={cn(
                  'h-2 w-full rounded-full transition-colors',
                  isActive ? STATUS_COLORS[status] : 'bg-muted'
                )}
              />
              <span
                className={cn(
                  'text-xs mt-1',
                  isCurrent ? 'font-medium text-foreground' : 'text-muted-foreground'
                )}
              >
                {step.label}
              </span>
            </div>
          </div>
        );
      })}
      {isSpecial && (
        <div className="flex flex-col items-center flex-1">
          <div className={cn('h-2 w-full rounded-full', STATUS_COLORS[status])} />
          <span className="text-xs mt-1 font-medium text-foreground">
            {status === 'needs_update' ? 'Needs Update' : 'Retired'}
          </span>
        </div>
      )}
    </div>
  );
}
