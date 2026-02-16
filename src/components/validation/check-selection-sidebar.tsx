'use client';

import { useState } from 'react';
import { Zap, Lock, Loader2 } from 'lucide-react';
import { Checkbox } from '@/components/ui/checkbox';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from '@/components/ui/tooltip';
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from '@/components/ui/alert-dialog';
import type { DocumentOrigin } from '@/types/database';
import { getValidationProfile, type DocTypeId } from '@/lib/constants/doc-types';

export interface CheckDefinition {
  id: string;
  label: string;
  group: 'universal' | 'document';
  isLlm: boolean;
  options?: Array<{
    type: 'number';
    paramKey: string;
    label: string;
    min: number;
    max: number;
    defaultValue: string;
  }>;
}

export const ALL_CHECKS: CheckDefinition[] = [
  // Universal checks (always available)
  { id: 'negative_constraints', label: 'Placeholders & Stubs', group: 'universal', isLlm: false },
  { id: 'duplication', label: 'Duplication Detection', group: 'universal', isLlm: false },
  { id: 'structure', label: 'Structural Issues', group: 'universal', isLlm: false },
  { id: 'incomplete_content', label: 'Incomplete Content', group: 'universal', isLlm: false },
  { id: 'lazy_writing', label: 'Lazy Writing', group: 'universal', isLlm: false },
  { id: 'cross_references', label: 'Cross-Reference Integrity', group: 'universal', isLlm: false },
  {
    id: 'section_length',
    label: 'Section Length',
    group: 'universal',
    isLlm: false,
    options: [
      {
        type: 'number',
        paramKey: 'minWords',
        label: 'Min',
        min: 1,
        max: 100000,
        defaultValue: '50',
      },
      {
        type: 'number',
        paramKey: 'maxWords',
        label: 'Max',
        min: 1,
        max: 100000,
        defaultValue: '5000',
      },
    ],
  },
  { id: 'tone_consistency', label: 'Tone Consistency', group: 'universal', isLlm: true },
  { id: 'thematic_repetition', label: 'Thematic Repetition', group: 'universal', isLlm: true },
  { id: 'coherence', label: 'Coherence Check', group: 'universal', isLlm: true },
  { id: 'prose_quality', label: 'Prose Quality', group: 'universal', isLlm: true },
  // Document checks (DSO-dependent)
  { id: 'reserved_tokens', label: 'Reserved Token Integrity', group: 'document', isLlm: false },
  { id: 'citation_integrity', label: 'Citation Integrity', group: 'document', isLlm: false },
  { id: 'required_terms', label: 'Required Terms Coverage', group: 'document', isLlm: false },
  { id: 'fact_integrity', label: 'Fact Integrity', group: 'document', isLlm: false },
  { id: 'word_count', label: 'Word Count Bounds', group: 'document', isLlm: false },
  { id: 'continuity', label: 'Continuity Check', group: 'document', isLlm: true },
];

interface CheckSelectionSidebarProps {
  origin: DocumentOrigin;
  selectedChecks: Set<string>;
  onToggleCheck: (checkId: string) => void;
  onRunValidation: () => void;
  isRunning: boolean;
}

export function CheckSelectionSidebar({
  origin,
  selectedChecks,
  onToggleCheck,
  onRunValidation,
  isRunning,
}: CheckSelectionSidebarProps) {
  const [showConfirm, setShowConfirm] = useState(false);

  const universalChecks = ALL_CHECKS.filter((c) => c.group === 'universal');
  const documentChecks = ALL_CHECKS.filter((c) => c.group === 'document');
  const isUploaded = origin === 'uploaded';

  const hasLlmChecks = ALL_CHECKS.some(
    (c) => c.isLlm && selectedChecks.has(c.id)
  );

  function handleRun() {
    if (hasLlmChecks) {
      setShowConfirm(true);
    } else {
      onRunValidation();
    }
  }

  return (
    <TooltipProvider>
      <div className="w-80 shrink-0 border-l bg-muted/30 p-4 space-y-6 overflow-y-auto">
        <div>
          <h3 className="text-sm font-semibold mb-3">Universal Checks</h3>
          <div className="space-y-2">
            {universalChecks.map((check) => (
              <CheckItem
                key={check.id}
                check={check}
                checked={selectedChecks.has(check.id)}
                disabled={isRunning}
                locked={false}
                onToggle={() => onToggleCheck(check.id)}
              />
            ))}
          </div>
        </div>

        <div>
          <h3 className="text-sm font-semibold mb-3">Document Checks</h3>
          <div className="space-y-2">
            {documentChecks.map((check) => (
              <CheckItem
                key={check.id}
                check={check}
                checked={selectedChecks.has(check.id)}
                disabled={isRunning || isUploaded}
                locked={isUploaded}
                lockReason="Not available for imported documents (requires DSO)"
                onToggle={() => onToggleCheck(check.id)}
              />
            ))}
          </div>
        </div>

        <Button
          className="w-full"
          onClick={handleRun}
          disabled={isRunning || selectedChecks.size === 0}
        >
          {isRunning ? (
            <>
              <Loader2 className="h-4 w-4 mr-2 animate-spin" />
              Running...
            </>
          ) : (
            `Run Validation (${selectedChecks.size})`
          )}
        </Button>

        <AlertDialog open={showConfirm} onOpenChange={setShowConfirm}>
          <AlertDialogContent>
            <AlertDialogHeader>
              <AlertDialogTitle>Run LLM Checks?</AlertDialogTitle>
              <AlertDialogDescription>
                You have selected checks that use the Gemini API and will consume
                API credits. This includes:{' '}
                {ALL_CHECKS.filter((c) => c.isLlm && selectedChecks.has(c.id))
                  .map((c) => c.label)
                  .join(', ')}
                . Do you want to continue?
              </AlertDialogDescription>
            </AlertDialogHeader>
            <AlertDialogFooter>
              <AlertDialogCancel>Cancel</AlertDialogCancel>
              <AlertDialogAction
                onClick={() => {
                  setShowConfirm(false);
                  onRunValidation();
                }}
              >
                Run Checks
              </AlertDialogAction>
            </AlertDialogFooter>
          </AlertDialogContent>
        </AlertDialog>
      </div>
    </TooltipProvider>
  );
}

function CheckItem({
  check,
  checked,
  disabled,
  locked,
  lockReason,
  onToggle,
}: {
  check: CheckDefinition;
  checked: boolean;
  disabled: boolean;
  locked: boolean;
  lockReason?: string;
  onToggle: () => void;
}) {
  const content = (
    <label
      className={`flex items-center gap-2 rounded-md border p-2 text-sm cursor-pointer transition-colors ${
        locked ? 'opacity-50 cursor-not-allowed' : 'hover:bg-muted/50'
      } ${checked && !locked ? 'border-primary bg-primary/5' : ''}`}
    >
      <Checkbox
        checked={checked && !locked}
        onCheckedChange={() => !locked && onToggle()}
        disabled={disabled || locked}
      />
      <span className="flex-1">{check.label}</span>
      {check.isLlm && (
        <Badge variant="outline" className="text-xs gap-1">
          <Zap className="h-3 w-3" />
          LLM
        </Badge>
      )}
      {locked && <Lock className="h-3 w-3 text-muted-foreground" />}
    </label>
  );

  if (locked && lockReason) {
    return (
      <Tooltip>
        <TooltipTrigger asChild>{content}</TooltipTrigger>
        <TooltipContent side="left">
          <p className="text-xs">{lockReason}</p>
        </TooltipContent>
      </Tooltip>
    );
  }

  return content;
}

/** Returns default check params (e.g. section_length.minWords) based on doc type profile. */
export function getDefaultCheckParams(docType?: string): Record<string, Record<string, string>> {
  const params: Record<string, Record<string, string>> = {};
  const profile = docType ? getValidationProfile(docType as DocTypeId) : null;

  for (const check of ALL_CHECKS) {
    if (check.options) {
      const checkParams: Record<string, string> = {};
      for (const opt of check.options) {
        let defaultVal = opt.defaultValue;
        // Override with profile value if available
        if (profile && check.id === 'section_length' && opt.paramKey === 'minWords') {
          defaultVal = String(profile.sectionLengthMinWords);
        }
        checkParams[opt.paramKey] = defaultVal;
      }
      params[check.id] = checkParams;
    }
  }

  return params;
}

/** Returns the default set of selected checks based on document origin and optional doc type. */
export function getDefaultChecks(origin: DocumentOrigin, docType?: string): Set<string> {
  if (docType) {
    const profile = getValidationProfile(docType as DocTypeId);
    // Filter profile defaults to only include checks valid for the origin
    const validIds = new Set(
      ALL_CHECKS.filter((c) => c.group === 'universal' || origin === 'created').map((c) => c.id)
    );
    return new Set(profile.defaultChecks.filter((id) => validIds.has(id)));
  }
  const defaults = ALL_CHECKS.filter(
    (c) => !c.isLlm && (c.group === 'universal' || origin === 'created')
  ).map((c) => c.id);
  return new Set(defaults);
}
