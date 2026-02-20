"use client";

import { useRouter } from "next/navigation";
import { useState, useEffect, useRef } from "react";
import { ArrowLeft, Loader2, Sparkles, RefreshCw } from "lucide-react";
import { Button } from "@/components/ui/button";
import { ReviewFacts } from "@/components/documents/creation/review-facts";
import { ReviewOutline } from "@/components/documents/creation/review-outline";
import { useCreationStore } from "@/lib/stores/creation-store";
import { api } from "@/lib/utils/api-client";
import { toast } from "sonner";
import type { ChapterIntentCard } from "@/types/generation";

interface OutlineSection {
  title: string;
  depth: number;
  order: number;
  contract: {
    purpose: string;
    required_terms?: string[];
    min_words?: number;
    max_words?: number;
  };
}

interface OutlineResponse {
  title: string;
  outline: OutlineSection[];
  facts: {
    key: string;
    value: string;
    data_type: string;
    confidence: number;
  }[];
  factAssignments: Record<number, string[]>;
  chapterIntentCards: ChapterIntentCard[];
}

export default function Phase3Page() {
  const router = useRouter();
  const [generating, setGenerating] = useState(false);
  const [outlineLoading, setOutlineLoading] = useState(false);
  const [outlineGenerated, setOutlineGenerated] = useState(false);
  const {
    title,
    docType,
    description,
    globalPrompt,
    templateId,
    qaAnswers,
    facts,
    outline,
    factAssignments,
    chapterIntentCards,
    setTitle,
    setFacts,
    setOutline,
    setFactAssignments,
    setChapterIntentCards,
    setPhase,
    reset,
  } = useCreationStore();

  // Auto-generate outline on first visit if not already generated
  const outlineRequested = useRef(false);
  useEffect(() => {
    if (outlineRequested.current) return;
    if (!outlineGenerated && docType && Object.keys(qaAnswers).length > 0) {
      outlineRequested.current = true;
      generateOutline();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  async function generateOutline() {
    if (!docType) return;

    setOutlineLoading(true);
    try {
      const { data, error } = await api.post<OutlineResponse>(
        "/wizard/outline",
        {
          doc_type: docType,
          answers: qaAnswers,
          template_id: templateId,
          global_prompt: globalPrompt,
        }
      );

      if (error || !data) {
        toast.error(error ?? "Failed to generate outline");
        return;
      }

      // Update title if suggested and we don't have one yet
      if (data.title && !title.trim()) {
        setTitle(data.title);
      }

      // Set outline items with unique IDs
      if (data.outline && data.outline.length > 0) {
        setOutline(
          data.outline.map((s, i) => ({
            id: `outline-${i}-${Date.now()}`,
            title: s.title,
            depth: s.depth,
            order: s.order ?? i,
            parentId: null,
            contract: s.contract ?? null,
          }))
        );
      }

      // Set extracted facts
      if (data.facts && data.facts.length > 0) {
        setFacts(
          data.facts.map((f) => ({
            id: crypto.randomUUID(),
            key: f.key,
            value: f.value,
            data_type: f.data_type ?? "text",
            confidence: f.confidence ?? 1,
          }))
        );
      }

      // Store fact assignments and chapter intent cards
      if (data.factAssignments) {
        setFactAssignments(data.factAssignments);
      }
      if (data.chapterIntentCards) {
        setChapterIntentCards(data.chapterIntentCards);
      }

      setOutlineGenerated(true);
      toast.success("Outline generated! Review and edit below.");
    } catch (err) {
      console.error("[Phase3] Outline generation error:", err);
      toast.error(`Failed to generate outline: ${err instanceof Error ? err.message : 'Unknown error'}`);
    } finally {
      setOutlineLoading(false);
    }
  }

  function handleBack() {
    setPhase(2);
    router.push("/documents/new/phase-2");
  }

  async function handleGenerate() {
    if (!title.trim() || !docType) return;

    setGenerating(true);
    try {
      // Build body, omitting null/undefined/empty optional fields
      const docBody: Record<string, unknown> = {
        title,
        doc_type: docType,
      };
      if (description) docBody.description = description;
      if (globalPrompt) docBody.global_prompt = globalPrompt;
      const uuidRegex =
        /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
      if (templateId && uuidRegex.test(templateId)) {
        docBody.template_id = templateId;
      }

      // 1. Create the document
      const { data: doc, error: docError } = await api.post<{ id: string }>(
        "/documents",
        docBody
      );

      if (docError || !doc) {
        throw new Error(docError || "Failed to create document");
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

      // 4. Pre-create DSO with fact assignments and chapter intent cards
      if (
        (factAssignments && Object.keys(factAssignments).length > 0) ||
        (chapterIntentCards && chapterIntentCards.length > 0)
      ) {
        await api.post(`/documents/${docId}/dso`, {
          fact_assignments: factAssignments,
          chapter_intent_cards: chapterIntentCards,
        });
      }

      // 5. Trigger generation
      const { error: jobError } = await api.post("/jobs", {
        document_id: docId,
        kind: "plan",
      });
      if (jobError) {
        toast.warning(
          `Document created but generation failed to start: ${jobError}`
        );
      } else {
        toast.success("Document created! Generation will begin shortly.");
      }

      reset();
      router.push(`/editor?doc=${docId}`);
    } catch (err) {
      toast.error(
        err instanceof Error
          ? err.message
          : "Failed to create document. Please try again."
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
          Step 3 of 3: Review your outline and start document generation
        </p>
      </div>

      {/* Progress indicator */}
      <div className="flex gap-2">
        <div className="h-2 flex-1 rounded-full bg-brand" />
        <div className="h-2 flex-1 rounded-full bg-brand" />
        <div className="h-2 flex-1 rounded-full bg-brand" />
      </div>

      {/* Title field */}
      <div className="space-y-2">
        <label htmlFor="doc-title" className="text-sm font-medium leading-none">
          Document Title
        </label>
        <input
          id="doc-title"
          type="text"
          value={title}
          onChange={(e) => setTitle(e.target.value)}
          className="flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-sm ring-offset-background file:border-0 file:bg-transparent file:text-sm file:font-medium placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2"
          placeholder="Document title"
        />
      </div>

      {/* Outline loading state */}
      {outlineLoading && (
        <div className="flex flex-col items-center justify-center py-16 space-y-4">
          <div className="relative">
            <Loader2 className="h-10 w-10 animate-spin text-brand" />
            <Sparkles className="absolute -top-1 -right-1 h-4 w-4 text-amber-500 animate-pulse" />
          </div>
          <div className="text-center">
            <p className="font-medium">Generating your outline...</p>
            <p className="text-sm text-muted-foreground mt-1">
              Building outline from template and polishing with AI
            </p>
          </div>
        </div>
      )}

      {/* Outline content */}
      {!outlineLoading && (
        <>
          {/* Regenerate button */}
          <div className="flex justify-end">
            <Button
              variant="outline"
              size="sm"
              onClick={generateOutline}
              disabled={outlineLoading}
              className="gap-1.5"
            >
              <RefreshCw className="h-3.5 w-3.5" />
              Regenerate Outline
            </Button>
          </div>

          <ReviewFacts />
          <ReviewOutline />
        </>
      )}

      {/* Navigation */}
      <div className="flex justify-between">
        <Button
          variant="outline"
          onClick={handleBack}
          size="lg"
          className="min-h-[48px]"
          disabled={generating || outlineLoading}
        >
          <ArrowLeft className="mr-2 h-4 w-4" />
          Back
        </Button>
        <Button
          onClick={handleGenerate}
          size="lg"
          className="min-h-[48px]"
          disabled={generating || outlineLoading || !title.trim()}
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
