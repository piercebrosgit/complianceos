"use client";

import { useState, useRef, useEffect, useCallback } from "react";
import {
  Send,
  Loader2,
  Bot,
  User,
  CheckCircle2,
  Circle,
  ArrowRight,
  LayoutTemplate,
  X,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Textarea } from "@/components/ui/textarea";
import { Progress } from "@/components/ui/progress";
import { cn } from "@/lib/utils";
import {
  useCreationStore,
  type ChatMessage,
} from "@/lib/stores/creation-store";
import { QUESTION_BANKS } from "@/lib/constants/question-banks";
import { DEFAULT_TEMPLATES } from "@/lib/constants/default-templates";
import {
  getWizardOpeningMessage,
  getFirstQuestion,
} from "@/lib/ai/prompts/wizard";
import { api } from "@/lib/utils/api-client";
import { SpeechButton } from "./speech-button";
import { useSpeechToText } from "@/lib/hooks/use-speech-to-text";

interface WizardChatResponse {
  ai_message: string;
  extracted_answers: Record<string, string | string[]>;
  next_question?: {
    id: string;
    type: "text" | "textarea" | "select" | "multiselect";
    options?: string[];
  };
  progress: {
    answered: string[];
    remaining: string[];
  };
  all_required_answered: boolean;
}

export function ConversationWizard() {
  const {
    docType,
    templateId,
    conversationHistory,
    answeredQuestions,
    allRequiredAnswered,
    qaAnswers,
    addMessage,
    setAnsweredQuestions,
    setAllRequiredAnswered,
    setQAAnswers,
    setTemplate,
    setTitle,
  } = useCreationStore();

  const [input, setInput] = useState("");
  const [loading, setLoading] = useState(false);
  const [showTemplateSuggestion, setShowTemplateSuggestion] = useState(false);
  const [suggestedTemplate, setSuggestedTemplate] = useState<{
    id: string;
    name: string;
    reason: string;
  } | null>(null);
  const [showTemplateList, setShowTemplateList] = useState(false);
  const scrollRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLTextAreaElement>(null);

  const questions = docType ? QUESTION_BANKS[docType] ?? [] : [];
  const requiredCount = questions.filter((q) => q.required).length;
  const answeredCount = answeredQuestions.length;
  const answeredRequired = questions
    .filter((q) => q.required)
    .filter((q) => answeredQuestions.includes(q.id)).length;
  const progressPercent =
    requiredCount > 0
      ? Math.round((answeredRequired / requiredCount) * 100)
      : 0;

  // Get the current question type for input rendering
  const lastAssistantMsg = [...conversationHistory]
    .reverse()
    .find((m) => m.role === "assistant");
  const currentQuestion = lastAssistantMsg?.nextQuestion;

  // Speech-to-text — when recognition ends (manually or automatically),
  // merge the final transcript into the input field.
  const speechToText = useSpeechToText(
    useCallback((transcript: string) => {
      setInput((prev) => (prev ? `${prev} ${transcript}` : transcript));
    }, [])
  );

  // Helper: get the full text the user can see in the textarea, including
  // any live (not-yet-finalized) speech transcript.
  function getVisibleText(): string {
    if (speechToText.isListening && speechToText.transcript) {
      return `${input} ${speechToText.transcript}`.trim();
    }
    return input.trim();
  }

  // Auto-scroll to bottom
  useEffect(() => {
    if (scrollRef.current) {
      scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
    }
  }, [conversationHistory, loading]);

  // Initialize conversation on first render — use ref to prevent
  // React strict mode from adding the opening message twice
  const initRef = useRef(false);
  useEffect(() => {
    if (docType && conversationHistory.length === 0 && !initRef.current) {
      initRef.current = true;
      const opening = getWizardOpeningMessage(docType);
      const firstQ = getFirstQuestion(docType);
      addMessage({
        role: "assistant",
        content: opening,
        nextQuestion: firstQ ?? undefined,
      });
    }
  }, [docType, conversationHistory.length, addMessage]);

  async function handleSend(overrideMessage?: string) {
    // Use the full visible text (input + any live speech transcript)
    const message = overrideMessage ?? getVisibleText();
    if (!message || loading || !docType) return;

    // Clear the speech transcript buffer (but keep STT listening so the
    // user doesn't have to toggle the mic on again for the next question).
    if (speechToText.isListening) {
      speechToText.clearTranscript();
    }

    // Add user message
    addMessage({ role: "user", content: message });
    setInput("");
    setLoading(true);

    try {
      // Build messages for API (plain text only)
      const messages = [
        ...conversationHistory.map((m) => ({
          role: m.role,
          content: m.content,
        })),
        { role: "user" as const, content: message },
      ];

      const { data, error } = await api.post<WizardChatResponse>(
        "/wizard/chat",
        {
          doc_type: docType,
          messages,
          answered_questions: answeredQuestions,
        }
      );

      if (error || !data) {
        addMessage({
          role: "assistant",
          content: error?.includes("Session expired")
            ? "Your session has expired. Redirecting to login..."
            : `Sorry, I had trouble processing that. (${
                error ?? "No response"
              }) Could you try again?`,
        });
        console.error("[Wizard] Chat error:", error);
        return;
      }

      // Update answered questions
      setAnsweredQuestions(data.progress.answered);
      setAllRequiredAnswered(data.all_required_answered);

      // Merge extracted answers into store
      if (Object.keys(data.extracted_answers).length > 0) {
        setQAAnswers(data.extracted_answers);

        // Auto-extract title if one of the answers looks like a title
        const titleAnswer =
          data.extracted_answers.title ??
          data.extracted_answers.product_name ??
          data.extracted_answers.research_title;
        if (titleAnswer && typeof titleAnswer === "string") {
          setTitle(titleAnswer);
        }
      }

      // Add AI response
      addMessage({
        role: "assistant",
        content: data.ai_message,
        nextQuestion: data.next_question,
      });

      // If all required answered and no template selected, trigger template suggestion
      if (
        data.all_required_answered &&
        !templateId &&
        !showTemplateSuggestion
      ) {
        setShowTemplateSuggestion(true);
        fetchTemplateSuggestion();
      }
    } catch (err) {
      console.error("[Wizard] Error:", err);
      addMessage({
        role: "assistant",
        content: "Something went wrong. Please try again.",
      });
    } finally {
      setLoading(false);
    }
  }

  async function fetchTemplateSuggestion() {
    if (!docType) return;

    const templates = DEFAULT_TEMPLATES.filter((t) => t.doc_type === docType);
    if (templates.length === 0) return;

    // Pick the first template as suggestion (in production, use AI)
    // For now, use the Gemini API to suggest
    try {
      const { data } = await api.post<{
        ai_message: string;
        suggested_template: { id: string; name: string; reason: string };
      }>("/wizard/chat", {
        doc_type: docType,
        messages: [
          ...conversationHistory.map((m) => ({
            role: m.role,
            content: m.content,
          })),
          {
            role: "user",
            content: `All my questions have been answered. Based on everything I've told you, which template would you suggest? Available templates: ${templates
              .map((t) => `"${t.name}" (${t.id}): ${t.description}`)
              .join(
                "; "
              )}. Respond with your suggestion in the ai_message field and include a suggested_template object with id, name, and reason fields.`,
          },
        ],
        answered_questions: answeredQuestions,
      });

      if (data) {
        // Try to parse a template suggestion from the response
        const templateMatch = templates.find(
          (t) =>
            data.ai_message?.toLowerCase().includes(t.name.toLowerCase()) ||
            data.ai_message?.toLowerCase().includes(t.id.toLowerCase())
        );

        if (templateMatch) {
          setSuggestedTemplate({
            id: templateMatch.id,
            name: templateMatch.name,
            reason: data.ai_message,
          });
        } else if (templates.length > 0) {
          // Fallback: suggest the first template
          setSuggestedTemplate({
            id: templates[0].id,
            name: templates[0].name,
            reason: `The "${
              templates[0].name
            }" template provides a solid structure for your ${docType.replace(
              /_/g,
              " "
            )}.`,
          });
        }

        addMessage({
          role: "assistant",
          content:
            data.ai_message ??
            `I'd recommend the "${templates[0].name}" template for your document. It provides a well-organized structure that fits what you've described.`,
          templateSuggestion: suggestedTemplate ?? {
            templateId: templates[0].id,
            templateName: templates[0].name,
            reason: "",
          },
        });
      }
    } catch {
      // Fallback
      if (templates.length > 0) {
        setSuggestedTemplate({
          id: templates[0].id,
          name: templates[0].name,
          reason: `The "${templates[0].name}" template is a great starting point for your document.`,
        });
      }
    }
  }

  function handleSelectTemplate(id: string, name: string) {
    setTemplate(id);
    setShowTemplateList(false);
    addMessage({
      role: "user",
      content: `I'll use the "${name}" template.`,
    });
    addMessage({
      role: "assistant",
      content: `Great choice! I'll use the "${name}" template as the basis for your outline. You're ready to proceed to outline generation.`,
    });
  }

  function handleNoTemplate() {
    setTemplate(null);
    setShowTemplateList(false);
    addMessage({
      role: "user",
      content: "No template — I want a custom outline.",
    });
    addMessage({
      role: "assistant",
      content:
        "No problem! I'll generate a fully custom outline based on everything you've told me. You're ready to proceed.",
    });
  }

  function handleKeyDown(e: React.KeyboardEvent<HTMLTextAreaElement>) {
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault();
      handleSend();
    }
  }

  const availableTemplates = docType
    ? DEFAULT_TEMPLATES.filter((t) => t.doc_type === docType)
    : [];

  return (
    <div className="flex flex-col h-[600px] border rounded-lg overflow-hidden bg-background">
      {/* Progress bar */}
      <div className="shrink-0 border-b px-4 py-3 space-y-2">
        <div className="flex items-center justify-between text-sm">
          <span className="text-muted-foreground">
            {answeredRequired}/{requiredCount} required questions answered
          </span>
          <span className="text-xs text-muted-foreground">
            {answeredCount}/{questions.length} total
          </span>
        </div>
        <Progress value={progressPercent} className="h-1.5" />
      </div>

      {/* Messages — min-h-0 is critical for flex children so the
          ScrollArea can actually shrink and scroll instead of growing. */}
      <div className="flex-1 min-h-0">
        <ScrollArea className="h-full p-4" ref={scrollRef}>
          <div className="space-y-4 max-w-2xl mx-auto">
            {conversationHistory.map((msg, i) => (
              <MessageBubble key={i} message={msg} />
            ))}

            {/* Template suggestion cards */}
            {showTemplateSuggestion && suggestedTemplate && !templateId && (
              <div className="space-y-3 pl-10">
                {/* Suggested template card */}
                <button
                  onClick={() =>
                    handleSelectTemplate(
                      suggestedTemplate.id,
                      suggestedTemplate.name
                    )
                  }
                  className="w-full text-left rounded-lg border-2 border-blue-200 dark:border-blue-800 bg-blue-50/50 dark:bg-blue-950/20 p-4 hover:border-blue-400 dark:hover:border-blue-600 transition-colors"
                >
                  <div className="flex items-center gap-2 mb-1">
                    <LayoutTemplate className="h-4 w-4 text-blue-600" />
                    <span className="font-medium text-sm">
                      {suggestedTemplate.name}
                    </span>
                    <Badge
                      variant="secondary"
                      className="text-[10px] bg-blue-100 text-blue-700 dark:bg-blue-900 dark:text-blue-300"
                    >
                      Recommended
                    </Badge>
                  </div>
                  <p className="text-xs text-muted-foreground">
                    Click to use this template
                  </p>
                </button>

                {/* Other options */}
                <div className="flex gap-2">
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => setShowTemplateList(true)}
                    className="text-xs"
                  >
                    Choose a different template
                  </Button>
                  <Button
                    variant="ghost"
                    size="sm"
                    onClick={handleNoTemplate}
                    className="text-xs"
                  >
                    No template
                  </Button>
                </div>

                {/* Template list */}
                {showTemplateList && (
                  <div className="space-y-2 border rounded-lg p-3 bg-muted/30">
                    <div className="flex items-center justify-between">
                      <p className="text-xs font-medium text-muted-foreground">
                        Available Templates
                      </p>
                      <Button
                        variant="ghost"
                        size="icon"
                        className="h-6 w-6"
                        onClick={() => setShowTemplateList(false)}
                      >
                        <X className="h-3 w-3" />
                      </Button>
                    </div>
                    {availableTemplates.map((t) => (
                      <button
                        key={t.id}
                        onClick={() => handleSelectTemplate(t.id, t.name)}
                        className="w-full text-left rounded-md border p-3 hover:bg-accent transition-colors"
                      >
                        <p className="text-sm font-medium">{t.name}</p>
                        <p className="text-xs text-muted-foreground">
                          {t.description}
                        </p>
                        <p className="text-xs text-muted-foreground mt-1">
                          {t.sections.length} sections
                        </p>
                      </button>
                    ))}
                  </div>
                )}
              </div>
            )}

            {/* Loading indicator */}
            {loading && (
              <div className="flex items-start gap-3">
                <div className="h-8 w-8 rounded-full bg-blue-100 dark:bg-blue-900/40 flex items-center justify-center shrink-0">
                  <Bot className="h-4 w-4 text-blue-600 dark:text-blue-400" />
                </div>
                <div className="rounded-lg bg-muted px-4 py-3">
                  <Loader2 className="h-4 w-4 animate-spin text-muted-foreground" />
                </div>
              </div>
            )}
          </div>
        </ScrollArea>
      </div>

      {/* Select/multiselect option chips (when applicable) */}
      {currentQuestion?.type === "select" &&
        currentQuestion.options &&
        !loading && (
          <div className="shrink-0 border-t px-4 py-2 flex flex-wrap gap-2">
            {currentQuestion.options.map((option) => (
              <Button
                key={option}
                variant="outline"
                size="sm"
                className="text-xs"
                onClick={() => handleSend(option)}
              >
                {option}
              </Button>
            ))}
          </div>
        )}

      {currentQuestion?.type === "multiselect" &&
        currentQuestion.options &&
        !loading && (
          <div className="shrink-0 border-t px-4 py-2 flex flex-wrap gap-2">
            {currentQuestion.options.map((option) => (
              <Button
                key={option}
                variant="outline"
                size="sm"
                className="text-xs"
                onClick={() => handleSend(option)}
              >
                {option}
              </Button>
            ))}
          </div>
        )}

      {/* Input area */}
      <div className="shrink-0 border-t p-3">
        <div className="flex items-end gap-2 max-w-2xl mx-auto">
          <Textarea
            ref={inputRef}
            value={
              speechToText.isListening
                ? `${input} ${speechToText.transcript}`.trim()
                : input
            }
            onChange={(e) => setInput(e.target.value)}
            onKeyDown={handleKeyDown}
            placeholder={
              allRequiredAnswered
                ? "Add more details or proceed to outline generation..."
                : "Type your answer..."
            }
            rows={currentQuestion?.type === "textarea" ? 4 : 1}
            className="min-h-[40px] max-h-[160px] resize-none"
            disabled={loading}
          />
          <SpeechButton
            isListening={speechToText.isListening}
            isSupported={speechToText.isSupported}
            onToggle={() =>
              speechToText.isListening
                ? speechToText.stop()
                : speechToText.start()
            }
          />
          <Button
            size="icon"
            onClick={() => handleSend()}
            disabled={!getVisibleText() || loading}
            className="h-10 w-10 shrink-0"
          >
            <Send className="h-4 w-4" />
          </Button>
        </div>
      </div>
    </div>
  );
}

function MessageBubble({ message }: { message: ChatMessage }) {
  const isUser = message.role === "user";

  return (
    <div className={cn("flex items-start gap-3", isUser && "flex-row-reverse")}>
      <div
        className={cn(
          "h-8 w-8 rounded-full flex items-center justify-center shrink-0",
          isUser
            ? "bg-primary text-primary-foreground"
            : "bg-blue-100 dark:bg-blue-900/40"
        )}
      >
        {isUser ? (
          <User className="h-4 w-4" />
        ) : (
          <Bot className="h-4 w-4 text-blue-600 dark:text-blue-400" />
        )}
      </div>
      <div
        className={cn(
          "rounded-lg px-4 py-3 max-w-[80%] text-sm",
          isUser ? "bg-primary text-primary-foreground" : "bg-muted"
        )}
      >
        <p className="whitespace-pre-wrap">{message.content}</p>
      </div>
    </div>
  );
}

/**
 * Progress sidebar showing which questions have been answered.
 */
export function QuestionProgress() {
  const { docType, answeredQuestions } = useCreationStore();
  const questions = docType ? QUESTION_BANKS[docType] ?? [] : [];

  // Group by section
  const sections = [...new Set(questions.map((q) => q.section))];

  return (
    <div className="space-y-3">
      <p className="text-xs font-medium text-muted-foreground uppercase tracking-wider">
        Questions
      </p>
      {sections.map((section) => {
        const sectionQs = questions.filter((q) => q.section === section);
        return (
          <div key={section} className="space-y-1">
            <p className="text-xs font-medium">{section}</p>
            {sectionQs.map((q) => {
              const isAnswered = answeredQuestions.includes(q.id);
              return (
                <div
                  key={q.id}
                  className="flex items-center gap-2 text-xs text-muted-foreground"
                >
                  {isAnswered ? (
                    <CheckCircle2 className="h-3 w-3 text-green-600" />
                  ) : (
                    <Circle className="h-3 w-3" />
                  )}
                  <span className={cn(isAnswered && "line-through opacity-60")}>
                    {q.question}
                  </span>
                  {q.required && !isAnswered && (
                    <span className="text-red-500">*</span>
                  )}
                </div>
              );
            })}
          </div>
        );
      })}
    </div>
  );
}
