"use client";

import { create } from "zustand";
import { persist } from "zustand/middleware";
import type { DocType } from "@/types/database";

export interface ContextSource {
  id: string;
  type: "file" | "url" | "note";
  name: string;
  content: string;
  fileSize?: number;
  mimeType?: string;
  url?: string;
  status: "pending" | "processing" | "ready" | "error";
}

export interface OutlineItem {
  id: string;
  title: string;
  depth: number;
  order: number;
  parentId: string | null;
  contract: {
    purpose: string;
    required_terms?: string[];
    min_words?: number;
    max_words?: number;
    tone?: string;
    constraints?: string[];
  } | null;
}

export interface FactItem {
  key: string;
  value: string;
  data_type: string;
  confidence: number;
  source?: string;
}

export interface ChatMessage {
  role: "user" | "assistant";
  content: string;
  /** For assistant messages: metadata about the next question to render proper input */
  nextQuestion?: {
    id: string;
    type: "text" | "textarea" | "select" | "multiselect";
    options?: string[];
  };
  /** For assistant messages that include template suggestion */
  templateSuggestion?: {
    templateId: string;
    templateName: string;
    reason: string;
  };
}

export type WizardMode = "conversation" | "form";

interface CreationStore {
  currentPhase: 1 | 2 | 3;
  docType: DocType | null;
  templateId: string | null;
  title: string;
  description: string;
  globalPrompt: string;
  qaAnswers: Record<string, string | string[]>;
  contextSources: ContextSource[];
  facts: FactItem[];
  outline: OutlineItem[];

  // Wizard conversation state
  wizardMode: WizardMode;
  conversationHistory: ChatMessage[];
  answeredQuestions: string[];
  allRequiredAnswered: boolean;
  outlineGenerated: boolean;

  // Phase navigation
  setPhase: (phase: 1 | 2 | 3) => void;
  nextPhase: () => void;
  prevPhase: () => void;

  // Phase 1 actions
  setDocType: (type: DocType | null) => void;
  setTemplate: (id: string | null) => void;

  // Phase 2 actions
  setTitle: (title: string) => void;
  setDescription: (desc: string) => void;
  setGlobalPrompt: (prompt: string) => void;
  setQAAnswer: (questionId: string, answer: string | string[]) => void;
  setQAAnswers: (answers: Record<string, string | string[]>) => void;
  addContextSource: (source: ContextSource) => void;
  updateContextSource: (id: string, updates: Partial<ContextSource>) => void;
  removeContextSource: (id: string) => void;

  // Wizard conversation actions
  setWizardMode: (mode: WizardMode) => void;
  addMessage: (message: ChatMessage) => void;
  setAnsweredQuestions: (ids: string[]) => void;
  setAllRequiredAnswered: (value: boolean) => void;
  setOutlineGenerated: (value: boolean) => void;
  clearConversation: () => void;

  // Phase 3 actions
  setFacts: (facts: FactItem[]) => void;
  addFact: (fact: FactItem) => void;
  updateFact: (index: number, fact: FactItem) => void;
  removeFact: (index: number) => void;
  setOutline: (outline: OutlineItem[]) => void;
  updateOutlineItem: (id: string, updates: Partial<OutlineItem>) => void;
  moveOutlineItem: (
    id: string,
    newOrder: number,
    newParentId: string | null
  ) => void;
  addOutlineItem: (item: OutlineItem) => void;
  removeOutlineItem: (id: string) => void;

  reset: () => void;
}

const initialState = {
  currentPhase: 1 as const,
  docType: null,
  templateId: null,
  title: "",
  description: "",
  globalPrompt: "",
  qaAnswers: {} as Record<string, string | string[]>,
  contextSources: [] as ContextSource[],
  facts: [] as FactItem[],
  outline: [] as OutlineItem[],
  wizardMode: "conversation" as WizardMode,
  conversationHistory: [] as ChatMessage[],
  answeredQuestions: [] as string[],
  allRequiredAnswered: false,
  outlineGenerated: false,
};

export const useCreationStore = create<CreationStore>()(
  persist(
    (set) => ({
      ...initialState,

      setPhase: (phase) => set({ currentPhase: phase }),
      nextPhase: () =>
        set((state) => ({
          currentPhase: Math.min(state.currentPhase + 1, 3) as 1 | 2 | 3,
        })),
      prevPhase: () =>
        set((state) => ({
          currentPhase: Math.max(state.currentPhase - 1, 1) as 1 | 2 | 3,
        })),

      setDocType: (type) => set({ docType: type }),
      setTemplate: (id) => set({ templateId: id }),

      setTitle: (title) => set({ title }),
      setDescription: (desc) => set({ description: desc }),
      setGlobalPrompt: (prompt) => set({ globalPrompt: prompt }),
      setQAAnswer: (questionId, answer) =>
        set((state) => ({
          qaAnswers: { ...state.qaAnswers, [questionId]: answer },
        })),
      setQAAnswers: (answers) =>
        set((state) => ({
          qaAnswers: { ...state.qaAnswers, ...answers },
        })),
      addContextSource: (source) =>
        set((state) => ({ contextSources: [...state.contextSources, source] })),
      updateContextSource: (id, updates) =>
        set((state) => ({
          contextSources: state.contextSources.map((s) =>
            s.id === id ? { ...s, ...updates } : s
          ),
        })),
      removeContextSource: (id) =>
        set((state) => ({
          contextSources: state.contextSources.filter((s) => s.id !== id),
        })),

      // Wizard conversation actions
      setWizardMode: (mode) => set({ wizardMode: mode }),
      addMessage: (message) =>
        set((state) => ({
          conversationHistory: [...state.conversationHistory, message],
        })),
      setAnsweredQuestions: (ids) => set({ answeredQuestions: ids }),
      setAllRequiredAnswered: (value) => set({ allRequiredAnswered: value }),
      setOutlineGenerated: (value) => set({ outlineGenerated: value }),
      clearConversation: () =>
        set({
          conversationHistory: [],
          answeredQuestions: [],
          allRequiredAnswered: false,
          outlineGenerated: false,
          qaAnswers: {},
          title: "",
          description: "",
          globalPrompt: "",
          templateId: null,
          facts: [],
          outline: [],
        }),

      setFacts: (facts) => set({ facts }),
      addFact: (fact) => set((state) => ({ facts: [...state.facts, fact] })),
      updateFact: (index, fact) =>
        set((state) => ({
          facts: state.facts.map((f, i) => (i === index ? fact : f)),
        })),
      removeFact: (index) =>
        set((state) => ({
          facts: state.facts.filter((_, i) => i !== index),
        })),

      setOutline: (outline) => set({ outline }),
      updateOutlineItem: (id, updates) =>
        set((state) => ({
          outline: state.outline.map((item) =>
            item.id === id ? { ...item, ...updates } : item
          ),
        })),
      moveOutlineItem: (id, newOrder, newParentId) =>
        set((state) => ({
          outline: state.outline.map((item) =>
            item.id === id
              ? { ...item, order: newOrder, parentId: newParentId }
              : item
          ),
        })),
      addOutlineItem: (item) =>
        set((state) => ({ outline: [...state.outline, item] })),
      removeOutlineItem: (id) =>
        set((state) => ({
          outline: state.outline.filter((item) => item.id !== id),
        })),

      reset: () => set(initialState),
    }),
    { name: "documentor-creation" }
  )
);
