'use client';

import { useRouter } from 'next/navigation';
import { useState } from 'react';
import { ArrowLeft, Loader2, Sparkles } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { ReviewFacts } from '@/components/documents/creation/review-facts';
import { ReviewOutline } from '@/components/documents/creation/review-outline';
import { useCreationStore } from '@/lib/stores/creation-store';
import { api } from '@/lib/utils/api-client';
import { toast } from 'sonner';

export default function Phase3Page() {
  const router = useRouter();
  const [generating, setGenerating] = useState(false);
  const {
    title,
    docType,
    description,
    globalPrompt,
    templateId,
    facts,
    outline,
    setPhase,
    reset,
  } = useCreationStore();

  function handleBack() {
    setPhase(2);
    router.push('/documents/new/phase-2');
  }

  async function handleGenerate() {
    if (!title.trim() || !docType) return;

    setGenerating(true);
    try {
      // 1. Create the document
      const { data: doc, error: docError } = await api.post<{ id: string }>(
        '/documents',
        {
          title,
          doc_type: docType,
          description,
          global_prompt: globalPrompt,
          template_id: templateId,
        }
      );

      if (docError || !doc) {
        throw new Error(docError || 'Failed to create document');
      }

      const docId = doc.id;

      // 2. Save facts
      if (facts.length > 0) {
        await Promise.all(
          facts.map((f) =>
            api.post(`/documents/${docId}/facts`, {
              key: f.key,
              value: f.value,
              data_type: f.data_type,
              confidence: f.confidence,
              source: f.source,
            })
          )
        );
      }

      // 3. Save outline sections
      if (outline.length > 0) {
        await Promise.all(
          outline.map((s) =>
            api.post(`/documents/${docId}/sections`, {
              title: s.title,
              depth: s.depth,
              order_index: s.order,
              parent_section_id: s.parentId,
              contract: s.contract,
            })
          )
        );
      }

      // 4. Trigger generation
      await api.post('/jobs', { document_id: docId, kind: 'plan' });

      toast.success('Document created! Generation will begin shortly.');
      reset();
      router.push(`/documents/${docId}`);
    } catch (err) {
      toast.error(
        err instanceof Error ? err.message : 'Failed to create document. Please try again.'
      );
    } finally {
      setGenerating(false);
    }
  }

  return (
    <div className="mx-auto max-w-4xl space-y-8">
      <div>
        <h1 className="text-3xl font-bold tracking-tight">Review & Generate</h1>
        <p className="text-muted-foreground mt-1">
          Step 3 of 3: Review your document plan and start generation
        </p>
      </div>

      {/* Progress indicator */}
      <div className="flex gap-2">
        <div className="h-2 flex-1 rounded-full bg-blue-600" />
        <div className="h-2 flex-1 rounded-full bg-blue-600" />
        <div className="h-2 flex-1 rounded-full bg-blue-600" />
      </div>

      <ReviewFacts />
      <ReviewOutline />

      {/* Navigation */}
      <div className="flex justify-between">
        <Button
          variant="outline"
          onClick={handleBack}
          size="lg"
          className="min-h-[48px]"
          disabled={generating}
        >
          <ArrowLeft className="mr-2 h-4 w-4" />
          Back
        </Button>
        <Button
          onClick={handleGenerate}
          size="lg"
          className="min-h-[48px]"
          disabled={generating || !title.trim()}
        >
          {generating ? (
            <>
              <Loader2 className="mr-2 h-4 w-4 animate-spin" />
              Creating...
            </>
          ) : (
            <>
              <Sparkles className="mr-2 h-4 w-4" />
              Generate Document
            </>
          )}
        </Button>
      </div>
    </div>
  );
}
