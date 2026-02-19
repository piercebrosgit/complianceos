"use client";

import { Suspense } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { useState, useMemo, useEffect } from "react";
import {
  ArrowLeft,
  ArrowRight,
  Plus,
  RotateCcw,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { GuidedQA } from "@/components/documents/creation/guided-qa";
import { ContextDrawer } from "@/components/documents/creation/context-drawer";
import { useCreationStore } from "@/lib/stores/creation-store";
import { QUESTION_BANKS } from "@/lib/constants/question-banks";
import { DEFAULT_TEMPLATES } from "@/lib/constants/default-templates";
import type { DocType } from "@/types/database";

function Phase2Content() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const [contextOpen, setContextOpen] = useState(false);
  const {
    docType,
    title,
    description,
    globalPrompt,
    qaAnswers,
    setTitle,
    setDescription,
    setGlobalPrompt,
    setDocType,
    setTemplate,
    setPhase,
    reset,
  } = useCreationStore();

  // Pre-populate from ?template= param (e.g. arriving from /templates page)
  useEffect(() => {
    const templateParam = searchParams.get("template");
    if (!templateParam) return;
    const template = DEFAULT_TEMPLATES.find((t) => t.id === templateParam);
    if (template) {
      setDocType(template.doc_type as DocType);
      setTemplate(template.id);
    }
  }, [searchParams, setDocType, setTemplate]);

  const questions = useMemo(
    () => QUESTION_BANKS[docType ?? ""] ?? [],
    [docType]
  );

  const requiredQuestions = useMemo(
    () => questions.filter((q) => q.required),
    [questions]
  );

  const answeredRequired = useMemo(
    () =>
      requiredQuestions.filter((q) => {
        const answer = qaAnswers[q.id];
        if (Array.isArray(answer)) return answer.length > 0;
        return !!answer?.trim();
      }),
    [requiredQuestions, qaAnswers]
  );

  const canProceed =
    !!title.trim() && answeredRequired.length === requiredQuestions.length;

  function handleBack() {
    setPhase(1);
    router.push("/documents/new/phase-1");
  }

  function handleNext() {
    setPhase(3);
    router.push("/documents/new/phase-3");
  }

  function handleStartOver() {
    reset();
    router.push("/documents/new/phase-1");
  }

  return (
    <div className="mx-auto max-w-5xl space-y-6">
      <div className="flex items-start justify-between">
        <div>
          <h1 className="text-3xl font-bold tracking-tight">
            Document Details
          </h1>
          <p className="text-muted-foreground mt-1">
            Step 2 of 3: Provide details and context for your document
          </p>
        </div>

        <Button
          variant="ghost"
          size="sm"
          onClick={handleStartOver}
          className="h-8 gap-1.5 text-xs text-muted-foreground hover:text-destructive"
          title="Clear all answers and start over"
        >
          <RotateCcw className="h-3.5 w-3.5" />
          Start Over
        </Button>
      </div>

      {/* Progress indicator */}
      <div className="flex gap-2">
        <div className="h-2 flex-1 rounded-full bg-brand" />
        <div className="h-2 flex-1 rounded-full bg-brand" />
        <div className="h-2 flex-1 rounded-full bg-muted" />
      </div>

      {/* Required questions progress */}
      {requiredQuestions.length > 0 && (
        <div className="rounded-lg border bg-muted/30 px-4 py-3">
          <div className="flex items-center justify-between text-sm">
            <span className="text-muted-foreground">
              {answeredRequired.length} of {requiredQuestions.length} required
              questions answered
            </span>
            <span className="font-medium">
              {Math.round(
                (answeredRequired.length / requiredQuestions.length) * 100
              )}
              %
            </span>
          </div>
          <div className="mt-2 h-2 w-full rounded-full bg-muted">
            <div
              className="h-2 rounded-full bg-brand transition-all duration-300"
              style={{
                width: `${
                  (answeredRequired.length / requiredQuestions.length) * 100
                }%`,
              }}
            />
          </div>
        </div>
      )}

      <div className="space-y-8">
        {/* Basic info */}
        <div className="space-y-4">
          <h2 className="text-xl font-semibold">Basic Information</h2>
          <div className="space-y-4">
            <div className="space-y-2">
              <Label htmlFor="title">
                Document Title <span className="text-destructive">*</span>
              </Label>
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
      </div>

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
          disabled={!canProceed}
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

export default function Phase2Page() {
  return (
    <Suspense
      fallback={<div className="mx-auto max-w-5xl p-8">Loading...</div>}
    >
      <Phase2Content />
    </Suspense>
  );
}
