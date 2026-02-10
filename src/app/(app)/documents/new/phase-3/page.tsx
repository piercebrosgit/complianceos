'use client';

import { useRouter } from 'next/navigation';
import { useState } from 'react';
import { ArrowLeft, Loader2, Sparkles } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { ReviewFacts } from '@/components/documents/creation/review-facts';
import { ReviewOutline } from '@/components/documents/creation/review-outline';
import { useCreationStore } from '@/lib/stores/creation-store';
import { toast } from 'sonner';

export default function Phase3Page() {
  const router = useRouter();
  const [generating, setGenerating] = useState(false);
  const { title, docType, setPhase, reset } = useCreationStore();

  function handleBack() {
    setPhase(2);
    router.push('/documents/new/phase-2');
  }

  async function handleGenerate() {
    if (!title.trim() || !docType) return;

    setGenerating(true);
    try {
      // TODO: Create document via API, then trigger plan job
      // const response = await fetch('/api/v1/documents', { ... });
      // const { data } = await response.json();
      // await fetch(`/api/v1/jobs`, { method: 'POST', body: JSON.stringify({ document_id: data.id, kind: 'plan' }) });
      // router.push(`/documents/${data.id}`);

      toast.success('Document created! Generation will begin shortly.');
      reset();
      router.push('/dashboard');
    } catch {
      toast.error('Failed to create document. Please try again.');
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
