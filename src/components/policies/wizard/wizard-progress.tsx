'use client';

import { cn } from '@/lib/utils';

interface WizardProgressProps {
  currentStep: number;
  totalSteps: number;
  labels?: string[];
}

export function WizardProgress({ currentStep, totalSteps, labels }: WizardProgressProps) {
  return (
    <div className="flex gap-2">
      {Array.from({ length: totalSteps }, (_, i) => (
        <div key={i} className="flex-1 space-y-1">
          <div
            className={cn(
              'h-2 rounded-full transition-colors',
              i < currentStep ? 'bg-brand' : i === currentStep ? 'bg-brand/50' : 'bg-muted'
            )}
          />
          {labels?.[i] && (
            <span className={cn('text-xs', i === currentStep ? 'text-foreground font-medium' : 'text-muted-foreground')}>
              {labels[i]}
            </span>
          )}
        </div>
      ))}
    </div>
  );
}
