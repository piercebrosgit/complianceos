'use client';

import { useMemo } from 'react';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { Label } from '@/components/ui/label';
import { Badge } from '@/components/ui/badge';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
} from '@/components/ui/accordion';
import { useCreationStore } from '@/lib/stores/creation-store';
import { QUESTION_BANKS, type QAQuestion } from '@/lib/constants/question-banks';
import { cn } from '@/lib/utils';

function MultiSelect({
  options,
  value,
  onChange,
  placeholder,
}: {
  options: string[];
  value: string[];
  onChange: (val: string[]) => void;
  placeholder: string;
}) {
  function toggle(opt: string) {
    if (value.includes(opt)) {
      onChange(value.filter((v) => v !== opt));
    } else {
      onChange([...value, opt]);
    }
  }

  return (
    <div className="space-y-2">
      <p className="text-xs text-muted-foreground">{placeholder}</p>
      <div className="flex flex-wrap gap-2">
        {options.map((opt) => (
          <button
            key={opt}
            type="button"
            onClick={() => toggle(opt)}
            className={cn(
              'inline-flex items-center rounded-full border px-3 py-1 text-sm transition-colors cursor-pointer',
              value.includes(opt)
                ? 'bg-primary text-primary-foreground border-primary'
                : 'bg-background hover:bg-accent'
            )}
          >
            {opt}
          </button>
        ))}
      </div>
    </div>
  );
}

function QuestionField({
  question,
  value,
  onChange,
}: {
  question: QAQuestion;
  value: string | string[];
  onChange: (val: string | string[]) => void;
}) {
  const stringValue = Array.isArray(value) ? value.join(', ') : value || '';
  const arrayValue = Array.isArray(value) ? value : value ? [value] : [];

  switch (question.type) {
    case 'textarea':
      return (
        <Textarea
          value={stringValue}
          onChange={(e) => onChange(e.target.value)}
          placeholder={question.description}
          rows={3}
        />
      );
    case 'select':
      return (
        <Select value={stringValue} onValueChange={(v) => onChange(v)}>
          <SelectTrigger className="min-h-[48px]">
            <SelectValue placeholder={question.description} />
          </SelectTrigger>
          <SelectContent>
            {question.options?.map((opt) => (
              <SelectItem key={opt} value={opt}>
                {opt}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      );
    case 'multiselect':
      return (
        <MultiSelect
          options={question.options ?? []}
          value={arrayValue}
          onChange={onChange}
          placeholder={question.description}
        />
      );
    default:
      return (
        <Input
          value={stringValue}
          onChange={(e) => onChange(e.target.value)}
          placeholder={question.description}
          className="min-h-[48px]"
        />
      );
  }
}

function isAnswered(value: string | string[] | undefined): boolean {
  if (!value) return false;
  if (Array.isArray(value)) return value.length > 0;
  return !!value.trim();
}

export function GuidedQA({ docType }: { docType: string }) {
  const { qaAnswers, setQAAnswer } = useCreationStore();
  const questions = QUESTION_BANKS[docType] || [];

  const { sections, sectionStats } = useMemo(() => {
    const secs = questions.reduce<Record<string, QAQuestion[]>>((acc, q) => {
      if (!acc[q.section]) acc[q.section] = [];
      acc[q.section].push(q);
      return acc;
    }, {});

    const stats: Record<string, { total: number; answered: number; requiredTotal: number; requiredAnswered: number }> = {};
    for (const [section, qs] of Object.entries(secs)) {
      const required = qs.filter((q) => q.required);
      stats[section] = {
        total: qs.length,
        answered: qs.filter((q) => isAnswered(qaAnswers[q.id])).length,
        requiredTotal: required.length,
        requiredAnswered: required.filter((q) => isAnswered(qaAnswers[q.id])).length,
      };
    }

    return { sections: secs, sectionStats: stats };
  }, [questions, qaAnswers]);

  if (questions.length === 0) return null;

  return (
    <div className="space-y-4">
      <h2 className="text-xl font-semibold">Document Details</h2>
      <p className="text-sm text-muted-foreground">
        Answer these questions to help generate a better document. Required
        fields are marked with *.
      </p>
      <Accordion type="multiple" defaultValue={Object.keys(sections)}>
        {Object.entries(sections).map(([section, sectionQuestions]) => {
          const stats = sectionStats[section];
          const hasUnansweredRequired = stats.requiredAnswered < stats.requiredTotal;

          return (
            <AccordionItem key={section} value={section}>
              <AccordionTrigger className="min-h-[48px]">
                <div className="flex items-center gap-2">
                  {section}
                  <Badge
                    variant={hasUnansweredRequired ? 'destructive' : 'secondary'}
                    className="text-[10px] px-1.5 py-0"
                  >
                    {stats.answered}/{stats.total}
                  </Badge>
                </div>
              </AccordionTrigger>
              <AccordionContent className="space-y-4 pt-2">
                {sectionQuestions.map((q) => {
                  const answered = isAnswered(qaAnswers[q.id]);
                  const showWarning = q.required && !answered;

                  return (
                    <div
                      key={q.id}
                      className={cn(
                        'space-y-2 rounded-md p-3 -mx-3 transition-colors',
                        showWarning && 'bg-destructive/5 border border-destructive/20'
                      )}
                    >
                      <Label className="flex items-center gap-1.5">
                        {q.question}
                        {q.required && (
                          <span className="text-destructive">*</span>
                        )}
                        {showWarning && (
                          <span className="text-xs text-destructive font-normal">
                            Required
                          </span>
                        )}
                      </Label>
                      <QuestionField
                        question={q}
                        value={qaAnswers[q.id] ?? ''}
                        onChange={(val) => setQAAnswer(q.id, val)}
                      />
                    </div>
                  );
                })}
              </AccordionContent>
            </AccordionItem>
          );
        })}
      </Accordion>
    </div>
  );
}
