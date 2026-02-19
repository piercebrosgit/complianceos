'use client';

import { Suspense } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import { useEffect } from 'react';
import { TypeSelector } from '@/components/documents/creation/type-selector';
import { TemplatePicker } from '@/components/documents/creation/template-picker';
import { Button } from '@/components/ui/button';
import { useCreationStore } from '@/lib/stores/creation-store';
import { DEFAULT_TEMPLATES } from '@/lib/constants/default-templates';
import type { DocType } from '@/types/database';
import { ArrowRight } from 'lucide-react';

function Phase1Content() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const { docType, setDocType, setTemplate, setPhase } = useCreationStore();

  // Handle ?type= param (existing behavior)
  useEffect(() => {
    const typeParam = searchParams.get('type');
    if (typeParam) {
      setDocType(typeParam as Parameters<typeof setDocType>[0]);
    }
  }, [searchParams, setDocType]);

  // Safety net: if ?template= param is present, pre-populate and redirect to Phase 2
  useEffect(() => {
    const templateParam = searchParams.get('template');
    if (!templateParam) return;
    const template = DEFAULT_TEMPLATES.find((t) => t.id === templateParam);
    if (template) {
      setDocType(template.doc_type as DocType);
      setTemplate(template.id);
      setPhase(2);
      router.replace(`/documents/new/phase-2?template=${template.id}`);
    }
  }, [searchParams, setDocType, setTemplate, setPhase, router]);

  function handleNext() {
    if (!docType) return;
    setPhase(2);
    router.push('/documents/new/phase-2');
  }

  return (
    <div className="mx-auto max-w-4xl space-y-8">
      <div>
        <h1 className="text-3xl font-bold tracking-tight">Create New Document</h1>
        <p className="text-muted-foreground mt-1">
          Step 1 of 3: Choose your document type and template
        </p>
      </div>

      {/* Progress indicator */}
      <div className="flex gap-2">
        <div className="h-2 flex-1 rounded-full bg-brand" />
        <div className="h-2 flex-1 rounded-full bg-muted" />
        <div className="h-2 flex-1 rounded-full bg-muted" />
      </div>

      <TypeSelector />

      {docType && <TemplatePicker />}

      <div className="flex justify-end">
        <Button
          onClick={handleNext}
          disabled={!docType}
          size="lg"
          className="min-h-[48px]"
        >
          Continue
          <ArrowRight className="ml-2 h-4 w-4" />
        </Button>
      </div>
    </div>
  );
}

export default function Phase1Page() {
  return (
    <Suspense fallback={<div className="mx-auto max-w-4xl p-8">Loading...</div>}>
      <Phase1Content />
    </Suspense>
  );
}
