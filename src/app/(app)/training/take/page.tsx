'use client';

import { useState, useEffect } from 'react';
import { useSearchParams } from 'next/navigation';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Progress } from '@/components/ui/progress';
import { toast } from 'sonner';
import {
  GraduationCap,
  ChevronRight,
  CheckCircle,
  ArrowRight,
  Loader2,
} from 'lucide-react';

interface CourseContent {
  course: {
    id: string;
    title: string;
    description: string | null;
    passing_score: number;
  };
  modules: Array<{
    id: string;
    title: string;
    content_html: string | null;
    order_index: number;
    quiz: {
      id: string;
      questions: Array<{
        question: string;
        options: string[];
        correct_index: number;
        explanation: string;
      }>;
    } | null;
  }>;
  progress: Array<{
    module_id: string;
    completed_at: string | null;
    quiz_score: number | null;
  }>;
  assignment: {
    id: string;
    status: string;
    score: number | null;
  };
}

export default function TakeCoursePage() {
  const searchParams = useSearchParams();
  const token = searchParams.get('token');

  const [content, setContent] = useState<CourseContent | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [activeModule, setActiveModule] = useState<number>(0);
  const [quizAnswers, setQuizAnswers] = useState<Record<number, number>>({});
  const [quizSubmitted, setQuizSubmitted] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    if (!token) {
      setError('No access token provided. Check your email link.');
      setLoading(false);
      return;
    }
    fetch(`/api/v1/training/access?token=${encodeURIComponent(token)}`)
      .then(async (res) => {
        if (!res.ok) {
          const err = await res.json().catch(() => ({}));
          throw new Error(err.error || 'Invalid or expired access token.');
        }
        return res.json();
      })
      .then((data) => setContent(data.data))
      .catch((err) => setError(err.message))
      .finally(() => setLoading(false));
  }, [token]);

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-[60vh]">
        <Loader2 className="h-8 w-8 animate-spin text-brand" />
      </div>
    );
  }

  if (error || !content) {
    return (
      <div className="flex items-center justify-center min-h-[60vh]">
        <Card className="max-w-md">
          <CardContent className="py-12 text-center">
            <GraduationCap className="h-12 w-12 mx-auto text-muted-foreground/30 mb-4" />
            <p className="text-lg font-medium">Access Error</p>
            <p className="text-sm text-muted-foreground mt-1">
              {error || 'Unable to load course content.'}
            </p>
          </CardContent>
        </Card>
      </div>
    );
  }

  const { course, modules: courseModules, progress, assignment } = content;
  const sortedModules = [...courseModules].sort((a, b) => a.order_index - b.order_index);
  const currentModule = sortedModules[activeModule];
  const completedModules = progress.filter((p) => p.completed_at).length;
  const progressPercent = sortedModules.length > 0
    ? Math.round((completedModules / sortedModules.length) * 100)
    : 0;

  const isModuleCompleted = (moduleId: string) =>
    progress.some((p) => p.module_id === moduleId && p.completed_at);

  async function completeModule() {
    if (!currentModule || !token) return;
    setSubmitting(true);
    try {
      const body: Record<string, unknown> = {
        token,
        module_id: currentModule.id,
      };
      if (currentModule.quiz && quizSubmitted) {
        body.quiz_answers = quizAnswers;
      }
      const res = await fetch('/api/v1/training/access', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(body),
      });
      if (res.ok) {
        toast.success('Module completed!');
        // Reload content to get updated progress
        const refreshRes = await fetch(`/api/v1/training/access?token=${encodeURIComponent(token)}`);
        if (refreshRes.ok) {
          const data = await refreshRes.json();
          setContent(data.data);
        }
        // Move to next module
        if (activeModule < sortedModules.length - 1) {
          setActiveModule(activeModule + 1);
          setQuizAnswers({});
          setQuizSubmitted(false);
        }
      } else {
        toast.error('Failed to save progress');
      }
    } catch {
      toast.error('Failed to save progress');
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="max-w-4xl mx-auto space-y-6">
      {/* Course header */}
      <div>
        <h1 className="text-2xl font-bold tracking-tight">{course.title}</h1>
        {course.description && (
          <p className="text-muted-foreground mt-1">{course.description}</p>
        )}
        <div className="flex items-center gap-4 mt-3">
          <Progress value={progressPercent} className="flex-1 h-2" />
          <span className="text-sm text-muted-foreground whitespace-nowrap">
            {completedModules}/{sortedModules.length} modules
          </span>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-[240px_1fr] gap-6">
        {/* Module nav */}
        <nav className="space-y-1">
          {sortedModules.map((mod, idx) => {
            const completed = isModuleCompleted(mod.id);
            return (
              <button
                key={mod.id}
                onClick={() => {
                  setActiveModule(idx);
                  setQuizAnswers({});
                  setQuizSubmitted(false);
                }}
                className={`w-full text-left flex items-center gap-2 rounded-lg px-3 py-2 text-sm transition-colors ${
                  idx === activeModule
                    ? 'bg-brand/10 text-foreground font-medium'
                    : 'text-muted-foreground hover:bg-muted/50'
                }`}
              >
                {completed ? (
                  <CheckCircle className="h-4 w-4 text-green-500 shrink-0" />
                ) : (
                  <span className="flex items-center justify-center rounded-full bg-muted text-xs h-5 w-5 shrink-0">
                    {idx + 1}
                  </span>
                )}
                <span className="truncate">{mod.title}</span>
              </button>
            );
          })}
        </nav>

        {/* Module content */}
        <Card>
          <CardHeader>
            <CardTitle>{currentModule?.title ?? 'No modules'}</CardTitle>
          </CardHeader>
          <CardContent>
            {currentModule?.content_html ? (
              <div
                className="prose prose-sm dark:prose-invert max-w-none"
                dangerouslySetInnerHTML={{ __html: currentModule.content_html }}
              />
            ) : (
              <p className="text-muted-foreground">No content available for this module.</p>
            )}

            {/* Quiz */}
            {currentModule?.quiz && currentModule.quiz.questions.length > 0 && (
              <div className="mt-8 border-t pt-6">
                <h3 className="font-semibold mb-4">Quiz</h3>
                <div className="space-y-6">
                  {currentModule.quiz.questions.map((q, qi) => (
                    <div key={qi} className="space-y-2">
                      <p className="font-medium text-sm">
                        {qi + 1}. {q.question}
                      </p>
                      <div className="space-y-1.5">
                        {q.options.map((opt, oi) => (
                          <button
                            key={oi}
                            onClick={() => {
                              if (!quizSubmitted) {
                                setQuizAnswers({ ...quizAnswers, [qi]: oi });
                              }
                            }}
                            className={`w-full text-left rounded-lg border px-3 py-2 text-sm transition-colors ${
                              quizAnswers[qi] === oi
                                ? quizSubmitted
                                  ? oi === q.correct_index
                                    ? 'border-green-500 bg-green-500/10'
                                    : 'border-red-500 bg-red-500/10'
                                  : 'border-brand bg-brand/10'
                                : quizSubmitted && oi === q.correct_index
                                ? 'border-green-500 bg-green-500/5'
                                : 'hover:bg-muted/50'
                            }`}
                          >
                            {opt}
                          </button>
                        ))}
                      </div>
                      {quizSubmitted && quizAnswers[qi] !== q.correct_index && (
                        <p className="text-xs text-muted-foreground mt-1">
                          {q.explanation}
                        </p>
                      )}
                    </div>
                  ))}
                </div>
                {!quizSubmitted && (
                  <Button
                    className="mt-4"
                    onClick={() => setQuizSubmitted(true)}
                    disabled={Object.keys(quizAnswers).length < currentModule.quiz!.questions.length}
                  >
                    Submit Quiz
                  </Button>
                )}
              </div>
            )}

            {/* Complete module button */}
            <div className="mt-6 flex justify-end">
              {isModuleCompleted(currentModule?.id ?? '') ? (
                <Badge className="bg-green-500/10 text-green-600 border-green-500/20">
                  <CheckCircle className="h-3 w-3 mr-1" />
                  Completed
                </Badge>
              ) : (
                <Button onClick={completeModule} disabled={submitting}>
                  {submitting ? (
                    <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                  ) : (
                    <ArrowRight className="h-4 w-4 mr-2" />
                  )}
                  {submitting ? 'Saving...' : 'Complete Module'}
                </Button>
              )}
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
