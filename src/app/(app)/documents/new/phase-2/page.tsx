'use client';

import { useRouter } from 'next/navigation';
import { useState } from 'react';
import { ArrowLeft, ArrowRight, Plus } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { Label } from '@/components/ui/label';
import { GuidedQA } from '@/components/documents/creation/guided-qa';
import { ContextDrawer } from '@/components/documents/creation/context-drawer';
import { useCreationStore } from '@/lib/stores/creation-store';

export default function Phase2Page() {
  const router = useRouter();
  const [contextOpen, setContextOpen] = useState(false);
  const {
    docType,
    title,
    description,
    globalPrompt,
    setTitle,
    setDescription,
    setGlobalPrompt,
    setPhase,
  } = useCreationStore();

  function handleBack() {
    setPhase(1);
    router.push('/documents/new/phase-1');
  }

  function handleNext() {
    if (!title.trim()) return;
    setPhase(3);
    router.push('/documents/new/phase-3');
  }

  return (
    <div className="mx-auto max-w-4xl space-y-8">
      <div>
        <h1 className="text-3xl font-bold tracking-tight">Document Details</h1>
        <p className="text-muted-foreground mt-1">
          Step 2 of 3: Provide details and context for your document
        </p>
      </div>

      {/* Progress indicator */}
      <div className="flex gap-2">
        <div className="h-2 flex-1 rounded-full bg-blue-600" />
        <div className="h-2 flex-1 rounded-full bg-blue-600" />
        <div className="h-2 flex-1 rounded-full bg-muted" />
      </div>

      {/* Basic info */}
      <div className="space-y-4">
        <h2 className="text-xl font-semibold">Basic Information</h2>
        <div className="space-y-4">
          <div className="space-y-2">
            <Label htmlFor="title">Document Title *</Label>
            <Input
              id="title"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="Enter a title for your document"
              className="min-h-[48px]"
            />
          </div>
          <div className="space-y-2">
            <Label htmlFor="description">Description</Label>
            <Textarea
              id="description"
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Brief description of what this document should cover"
              rows={3}
            />
          </div>
          <div className="space-y-2">
            <Label htmlFor="prompt">Global Instructions</Label>
            <Textarea
              id="prompt"
              value={globalPrompt}
              onChange={(e) => setGlobalPrompt(e.target.value)}
              placeholder="Any specific instructions for the AI (tone, style, constraints...)"
              rows={4}
            />
          </div>
        </div>
      </div>

      {/* Context sources */}
      <div className="space-y-4">
        <div className="flex items-center justify-between">
          <h2 className="text-xl font-semibold">Context Sources</h2>
          <Button
            variant="outline"
            onClick={() => setContextOpen(true)}
            className="min-h-[48px]"
          >
            <Plus className="mr-2 h-4 w-4" />
            Add Context
          </Button>
        </div>
        <ContextDrawer open={contextOpen} onOpenChange={setContextOpen} />
      </div>

      {/* Guided Q&A */}
      {docType && <GuidedQA docType={docType} />}

      {/* Navigation */}
      <div className="flex justify-between">
        <Button
          variant="outline"
          onClick={handleBack}
          size="lg"
          className="min-h-[48px]"
        >
          <ArrowLeft className="mr-2 h-4 w-4" />
          Back
        </Button>
        <Button
          onClick={handleNext}
          disabled={!title.trim()}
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
