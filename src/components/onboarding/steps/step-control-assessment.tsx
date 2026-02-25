'use client'

import { useState, useMemo } from 'react'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Progress } from '@/components/ui/progress'
import { Switch } from '@/components/ui/switch'
import { Textarea } from '@/components/ui/textarea'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import { Checkbox } from '@/components/ui/checkbox'
import { ChevronDown, ChevronRight, HelpCircle } from 'lucide-react'
import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from '@/components/ui/tooltip'
import type { OnboardingProfile } from '../types'
import {
  getQuestionsForFrameworks,
  type ControlQuestion,
  type FrameworkQuestionBank,
} from '@/lib/grc/config/control-question-bank'

interface StepControlAssessmentProps {
  profile: OnboardingProfile
  update: <K extends keyof OnboardingProfile>(key: K, value: OnboardingProfile[K]) => void
}

function QuestionField({
  question,
  value,
  onChange,
}: {
  question: ControlQuestion
  value: any
  onChange: (val: any) => void
}) {
  switch (question.question_type) {
    case 'yes_no':
      return (
        <div className="flex items-center justify-between">
          <Switch checked={!!value} onCheckedChange={onChange} />
        </div>
      )

    case 'select':
    case 'frequency':
    case 'maturity':
      return (
        <Select value={value || ''} onValueChange={onChange}>
          <SelectTrigger className="w-full">
            <SelectValue placeholder="Select..." />
          </SelectTrigger>
          <SelectContent>
            {(question.options || []).map(opt => (
              <SelectItem key={opt} value={opt}>
                {opt}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      )

    case 'multi_select':
      return (
        <div className="grid grid-cols-2 gap-1.5">
          {(question.options || []).map(opt => {
            const selected: string[] = value || []
            return (
              <label
                key={opt}
                className="flex items-center gap-2 text-sm text-muted-foreground cursor-pointer hover:text-foreground transition-colors"
              >
                <Checkbox
                  checked={selected.includes(opt)}
                  onCheckedChange={() => {
                    const next = selected.includes(opt)
                      ? selected.filter(s => s !== opt)
                      : [...selected, opt]
                    onChange(next)
                  }}
                />
                {opt}
              </label>
            )
          })}
        </div>
      )

    case 'text':
      return (
        <Textarea
          value={value || ''}
          onChange={e => onChange(e.target.value)}
          rows={2}
          placeholder="Describe..."
          className="text-sm"
        />
      )

    default:
      return (
        <Input
          value={value || ''}
          onChange={e => onChange(e.target.value)}
          placeholder="Enter response..."
        />
      )
  }
}

function FrameworkSection({
  bank,
  responses,
  onResponse,
}: {
  bank: FrameworkQuestionBank
  responses: Record<string, any>
  onResponse: (questionId: string, value: any) => void
}) {
  const [expandedSections, setExpandedSections] = useState<Set<number>>(new Set([0]))

  const totalQuestions = bank.sections.reduce(
    (sum, s) => sum + s.questions.length,
    0
  )
  const answeredQuestions = bank.sections.reduce(
    (sum, s) =>
      sum +
      s.questions.filter(q => {
        const v = responses[q.id]
        return v !== undefined && v !== '' && v !== null
      }).length,
    0
  )

  const toggleSection = (idx: number) => {
    setExpandedSections(prev => {
      const next = new Set(prev)
      if (next.has(idx)) next.delete(idx)
      else next.add(idx)
      return next
    })
  }

  return (
    <div className="space-y-3">
      <div className="flex items-center justify-between">
        <h3 className="text-base font-semibold">{bank.display_name}</h3>
        <Badge variant="secondary" className="text-xs">
          {answeredQuestions}/{totalQuestions}
        </Badge>
      </div>
      <Progress
        value={totalQuestions > 0 ? (answeredQuestions / totalQuestions) * 100 : 0}
        className="h-2"
      />

      {bank.sections.map((section, sIdx) => {
        const isOpen = expandedSections.has(sIdx)
        const sectionAnswered = section.questions.filter(q => {
          const v = responses[q.id]
          return v !== undefined && v !== '' && v !== null
        }).length
        return (
          <div key={sIdx} className="rounded-lg border">
            <button
              onClick={() => toggleSection(sIdx)}
              className="flex w-full items-center gap-2 px-4 py-3 text-left hover:bg-muted/50 transition-colors"
            >
              {isOpen ? (
                <ChevronDown className="h-4 w-4 shrink-0" />
              ) : (
                <ChevronRight className="h-4 w-4 shrink-0" />
              )}
              <div className="flex-1 min-w-0">
                <p className="text-sm font-medium">{section.title}</p>
                <p className="text-xs text-muted-foreground truncate">
                  {section.description}
                </p>
              </div>
              <Badge variant="outline" className="text-xs shrink-0">
                {sectionAnswered}/{section.questions.length}
              </Badge>
            </button>
            {isOpen && (
              <div className="px-4 pb-4 space-y-4 border-t pt-4">
                {section.questions.map(q => (
                  <div key={q.id} className="space-y-1.5">
                    <div className="flex items-start gap-2">
                      <Label className="text-sm leading-relaxed flex-1">
                        {q.question}
                      </Label>
                      {q.help_text && (
                        <TooltipProvider>
                          <Tooltip>
                            <TooltipTrigger asChild>
                              <HelpCircle className="h-4 w-4 text-muted-foreground shrink-0 mt-0.5 cursor-help" />
                            </TooltipTrigger>
                            <TooltipContent
                              side="left"
                              className="max-w-xs text-xs"
                            >
                              {q.help_text}
                            </TooltipContent>
                          </Tooltip>
                        </TooltipProvider>
                      )}
                    </div>
                    <div className="flex items-center gap-2">
                      <Badge variant="outline" className="text-[10px] shrink-0">
                        {q.control_ref}
                      </Badge>
                      <div className="flex-1">
                        <QuestionField
                          question={q}
                          value={responses[q.id]}
                          onChange={val => onResponse(q.id, val)}
                        />
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        )
      })}
    </div>
  )
}

export function StepControlAssessment({
  profile,
  update,
}: StepControlAssessmentProps) {
  const banks = useMemo(
    () => getQuestionsForFrameworks(profile.frameworks),
    [profile.frameworks]
  )

  const [activeFramework, setActiveFramework] = useState(0)

  const responses = profile.controlAssessmentResponses

  const handleResponse = (questionId: string, value: any) => {
    update('controlAssessmentResponses', {
      ...responses,
      [questionId]: value,
    })
  }

  if (banks.length === 0) {
    return (
      <div className="space-y-4">
        <h2 className="text-lg font-semibold text-foreground mb-4">
          Control Assessment
        </h2>
        <div className="text-center py-12 text-muted-foreground">
          <p>No frameworks selected.</p>
          <p className="text-sm mt-1">
            Go back to Step 2 to select compliance frameworks.
          </p>
        </div>
      </div>
    )
  }

  return (
    <div className="space-y-4">
      <h2 className="text-lg font-semibold text-foreground mb-2">
        Control Assessment
      </h2>
      <p className="text-sm text-muted-foreground mb-4">
        Answer these questions to assess your current control maturity. Your responses
        drive the gap analysis and remediation recommendations.
      </p>

      {/* Framework tabs */}
      {banks.length > 1 && (
        <div className="flex flex-wrap gap-2 mb-4">
          {banks.map((bank, idx) => (
            <Button
              key={bank.framework}
              variant={activeFramework === idx ? 'default' : 'outline'}
              size="sm"
              onClick={() => setActiveFramework(idx)}
            >
              {bank.display_name}
            </Button>
          ))}
        </div>
      )}

      {banks[activeFramework] && (
        <FrameworkSection
          bank={banks[activeFramework]}
          responses={responses}
          onResponse={handleResponse}
        />
      )}
    </div>
  )
}
