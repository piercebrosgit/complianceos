'use client';

import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { Label } from '@/components/ui/label';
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

export function GuidedQA({ docType }: { docType: string }) {
  const { qaAnswers, setQAAnswer } = useCreationStore();
  const questions = QUESTION_BANKS[docType] || [];

  if (questions.length === 0) return null;

  // Group questions by section
  const sections = questions.reduce<Record<string, QAQuestion[]>>((acc, q) => {
    if (!acc[q.section]) acc[q.section] = [];
    acc[q.section].push(q);
    return acc;
  }, {});

  return (
    <div className="space-y-4">
      <h2 className="text-xl font-semibold">Document Details</h2>
      <p className="text-sm text-muted-foreground">
        Answer these questions to help the AI understand what you need. Required
        fields are marked with *.
      </p>
      <Accordion type="multiple" defaultValue={Object.keys(sections)}>
        {Object.entries(sections).map(([section, sectionQuestions]) => (
          <AccordionItem key={section} value={section}>
            <AccordionTrigger className="min-h-[48px]">
              {section}
            </AccordionTrigger>
            <AccordionContent className="space-y-4 pt-2">
              {sectionQuestions.map((q) => (
                <div key={q.id} className="space-y-2">
                  <Label>
                    {q.question}
                    {q.required && (
                      <span className="text-destructive ml-1">*</span>
                    )}
                  </Label>
                  <QuestionField
                    question={q}
                    value={qaAnswers[q.id] ?? ''}
                    onChange={(val) => setQAAnswer(q.id, val)}
                  />
                </div>
              ))}
            </AccordionContent>
          </AccordionItem>
        ))}
      </Accordion>
    </div>
  );
}
