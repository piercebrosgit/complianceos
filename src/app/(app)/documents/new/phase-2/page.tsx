"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import {
  ArrowLeft,
  ArrowRight,
  Plus,
  MessageSquare,
  FormInput,
  RotateCcw,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { GuidedQA } from "@/components/documents/creation/guided-qa";
import { ContextDrawer } from "@/components/documents/creation/context-drawer";
import {
  ConversationWizard,
  QuestionProgress,
} from "@/components/documents/creation/conversation-wizard";
import { useCreationStore } from "@/lib/stores/creation-store";
import { cn } from "@/lib/utils";

export default function Phase2Page() {
  const router = useRouter();
  const [contextOpen, setContextOpen] = useState(false);
  const {
    docType,
    title,
    description,
    globalPrompt,
    wizardMode,
    allRequiredAnswered,
    setTitle,
    setDescription,
    setGlobalPrompt,
    setPhase,
    setWizardMode,
    clearConversation,
  } = useCreationStore();

  function handleBack() {
    setPhase(1);
    router.push("/documents/new/phase-1");
  }

  function handleNext() {
    setPhase(3);
    router.push("/documents/new/phase-3");
  }

  // In conversation mode, can proceed when all required are answered
  // In form mode, can proceed when title is filled
  const canProceed =
    wizardMode === "conversation" ? allRequiredAnswered : !!title.trim();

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

        {/* Mode toggle + reset */}
        <div className="flex items-center gap-2">
          <div className="flex items-center gap-1 rounded-lg border p-1">
            <Button
              variant={wizardMode === "conversation" ? "default" : "ghost"}
              size="sm"
              onClick={() => setWizardMode("conversation")}
              className="h-8 gap-1.5 text-xs"
            >
              <MessageSquare className="h-3.5 w-3.5" />
              Conversation
            </Button>
            <Button
              variant={wizardMode === "form" ? "default" : "ghost"}
              size="sm"
              onClick={() => setWizardMode("form")}
              className="h-8 gap-1.5 text-xs"
            >
              <FormInput className="h-3.5 w-3.5" />
              Form
            </Button>
          </div>
          <Button
            variant="ghost"
            size="sm"
            onClick={clearConversation}
            className="h-8 gap-1.5 text-xs text-muted-foreground hover:text-destructive"
            title="Clear conversation and start over"
          >
            <RotateCcw className="h-3.5 w-3.5" />
            Start Over
          </Button>
        </div>
      </div>

      {/* Progress indicator */}
      <div className="flex gap-2">
        <div className="h-2 flex-1 rounded-full bg-blue-600" />
        <div className="h-2 flex-1 rounded-full bg-blue-600" />
        <div className="h-2 flex-1 rounded-full bg-muted" />
      </div>

      {/* === CONVERSATION MODE === */}
      {wizardMode === "conversation" && (
        <div className="grid grid-cols-1 lg:grid-cols-[1fr_240px] gap-6">
          <div className="space-y-4">
            <ConversationWizard />

            {/* Context sources — available in both modes */}
            <div className="space-y-3">
              <div className="flex items-center justify-between">
                <h3 className="text-sm font-medium text-muted-foreground">
                  Context Sources (optional)
                </h3>
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => setContextOpen(true)}
                >
                  <Plus className="mr-1.5 h-3.5 w-3.5" />
                  Add Context
                </Button>
              </div>
              <ContextDrawer open={contextOpen} onOpenChange={setContextOpen} />
            </div>
          </div>

          {/* Question progress sidebar */}
          <aside className="hidden lg:block">
            <div className="sticky top-4 rounded-lg border p-4">
              <QuestionProgress />
            </div>
          </aside>
        </div>
      )}

      {/* === FORM MODE === */}
      {wizardMode === "form" && (
        <div className="space-y-8">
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
        </div>
      )}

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
          {wizardMode === "conversation" ? "Generate Outline" : "Continue"}
          <ArrowRight className="ml-2 h-4 w-4" />
        </Button>
      </div>
    </div>
  );
}
