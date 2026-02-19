'use client';

import {
  Shield,
  ClipboardCheck,
  ShieldAlert,
  FileSignature,
  Building2,
  BarChart3,
  MessageSquare,
  GitBranch,
  FileText,
} from 'lucide-react';
import { cn } from '@/lib/utils';
import { useCreationStore } from '@/lib/stores/creation-store';
import { DOC_TYPES } from '@/lib/constants/doc-types';

const iconMap: Record<string, React.ComponentType<{ className?: string }>> = {
  Shield,
  ClipboardCheck,
  ShieldAlert,
  FileSignature,
  Building2,
  BarChart3,
  MessageSquare,
  GitBranch,
  FileText,
};

export function TypeSelector() {
  const { docType, setDocType } = useCreationStore();

  return (
    <div className="space-y-4">
      <h2 className="text-xl font-semibold">Document Type</h2>
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
        {DOC_TYPES.map((type) => {
          const Icon = iconMap[type.icon] || FileText;
          const isSelected = docType === type.id;

          return (
            <button
              key={type.id}
              onClick={() => setDocType(type.id as Parameters<typeof setDocType>[0])}
              className={cn(
                'flex flex-col items-start gap-3 rounded-lg border-2 p-6 text-left transition-all min-h-[120px]',
                'hover:border-brand/50 hover:bg-accent',
                isSelected
                  ? 'border-brand bg-brand/5 shadow-sm'
                  : 'border-border'
              )}
            >
              <div
                className={cn(
                  'rounded-lg p-2',
                  isSelected ? 'bg-brand text-white' : 'bg-muted'
                )}
              >
                <Icon className="h-6 w-6" />
              </div>
              <div>
                <h3 className="font-semibold">{type.label}</h3>
                <p className="text-sm text-muted-foreground mt-1">
                  {type.description}
                </p>
              </div>
            </button>
          );
        })}
      </div>
    </div>
  );
}
