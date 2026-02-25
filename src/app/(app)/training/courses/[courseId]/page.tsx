'use client';

import { useState, useEffect } from 'react';
import { useParams, useRouter } from 'next/navigation';
import Link from 'next/link';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogFooter,
} from '@/components/ui/dialog';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Progress } from '@/components/ui/progress';
import { toast } from 'sonner';
import {
  ArrowLeft,
  BookOpen,
  Users,
  Clock,
  CheckCircle,
  Plus,
  Loader2,
  Send,
  Trash2,
} from 'lucide-react';

interface CourseDetail {
  id: string;
  title: string;
  description: string | null;
  policy_domain: string | null;
  content_type: string;
  duration_minutes: number;
  passing_score: number;
  is_active: boolean;
  created_at: string;
}

interface Module {
  id: string;
  title: string;
  content_html: string | null;
  order_index: number;
}

interface Assignment {
  id: string;
  email: string;
  status: string;
  assigned_at: string;
  due_date: string | null;
  completed_at: string | null;
  score: number | null;
}

export default function CourseDetailPage() {
  const params = useParams();
  const router = useRouter();
  const courseId = params.courseId as string;

  const [course, setCourse] = useState<CourseDetail | null>(null);
  const [modules, setModules] = useState<Module[]>([]);
  const [assignments, setAssignments] = useState<Assignment[]>([]);
  const [loading, setLoading] = useState(true);

  // Assign dialog
  const [assignOpen, setAssignOpen] = useState(false);
  const [assignEmail, setAssignEmail] = useState('');
  const [assignDue, setAssignDue] = useState('');
  const [assigning, setAssigning] = useState(false);

  useEffect(() => {
    fetchAll();
  }, [courseId]);

  async function fetchAll() {
    setLoading(true);
    try {
      const [courseRes, assignRes] = await Promise.all([
        fetch(`/api/v1/training/courses?id=${courseId}`),
        fetch(`/api/v1/training/assignments?course_id=${courseId}`),
      ]);
      if (courseRes.ok) {
        const data = await courseRes.json();
        setCourse(data.data?.course ?? null);
        setModules(data.data?.modules ?? []);
      }
      if (assignRes.ok) {
        const data = await assignRes.json();
        setAssignments(data.data ?? []);
      }
    } catch {
      // non-critical
    } finally {
      setLoading(false);
    }
  }

  async function handleAssign() {
    if (!assignEmail.trim()) {
      toast.error('Please enter an email address.');
      return;
    }
    setAssigning(true);
    try {
      const res = await fetch('/api/v1/training/assignments', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          course_id: courseId,
          email: assignEmail.trim(),
          due_date: assignDue || null,
        }),
      });
      if (!res.ok) {
        const err = await res.json().catch(() => ({}));
        throw new Error(err.error || 'Failed to assign');
      }
      toast.success(`Training assigned to ${assignEmail.trim()}`);
      setAssignOpen(false);
      setAssignEmail('');
      setAssignDue('');
      fetchAll();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Failed to assign');
    } finally {
      setAssigning(false);
    }
  }

  function getStatusBadge(status: string) {
    switch (status) {
      case 'completed':
        return <Badge className="bg-green-500/10 text-green-600 border-green-500/20">Completed</Badge>;
      case 'in_progress':
        return <Badge className="bg-blue-500/10 text-blue-600 border-blue-500/20">In Progress</Badge>;
      case 'overdue':
        return <Badge variant="destructive">Overdue</Badge>;
      default:
        return <Badge variant="secondary">Assigned</Badge>;
    }
  }

  if (loading) {
    return (
      <div className="space-y-6">
        <Button variant="ghost" onClick={() => router.back()}>
          <ArrowLeft className="h-4 w-4 mr-2" />
          Back
        </Button>
        <p className="text-muted-foreground text-center py-8">Loading...</p>
      </div>
    );
  }

  if (!course) {
    return (
      <div className="space-y-6">
        <Button variant="ghost" onClick={() => router.back()}>
          <ArrowLeft className="h-4 w-4 mr-2" />
          Back
        </Button>
        <p className="text-muted-foreground text-center py-8">Course not found.</p>
      </div>
    );
  }

  const completedCount = assignments.filter((a) => a.status === 'completed').length;

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-start justify-between">
        <div>
          <Link href="/training/courses" className="text-sm text-muted-foreground hover:text-foreground mb-2 inline-flex items-center gap-1">
            <ArrowLeft className="h-3 w-3" />
            Courses
          </Link>
          <h1 className="text-3xl font-bold tracking-tight">{course.title}</h1>
          {course.description && (
            <p className="text-muted-foreground mt-1">{course.description}</p>
          )}
        </div>
        <div className="flex gap-2">
          <Button variant="outline" onClick={() => setAssignOpen(true)}>
            <Send className="h-4 w-4 mr-2" />
            Assign
          </Button>
        </div>
      </div>

      {/* Stats */}
      <div className="grid gap-4 grid-cols-2 md:grid-cols-4">
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium text-muted-foreground">Modules</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="flex items-center gap-2">
              <BookOpen className="h-5 w-5 text-brand" />
              <span className="text-2xl font-bold">{modules.length}</span>
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium text-muted-foreground">Assigned</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="flex items-center gap-2">
              <Users className="h-5 w-5 text-blue-500" />
              <span className="text-2xl font-bold">{assignments.length}</span>
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium text-muted-foreground">Completed</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="flex items-center gap-2">
              <CheckCircle className="h-5 w-5 text-green-500" />
              <span className="text-2xl font-bold">{completedCount}</span>
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium text-muted-foreground">Duration</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="flex items-center gap-2">
              <Clock className="h-5 w-5 text-muted-foreground" />
              <span className="text-2xl font-bold">{course.duration_minutes}m</span>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Tabs: Modules | Assignments */}
      <Tabs defaultValue="modules">
        <TabsList>
          <TabsTrigger value="modules">Modules</TabsTrigger>
          <TabsTrigger value="assignments">
            Assignments
            {assignments.length > 0 && (
              <Badge variant="secondary" className="ml-1.5 text-[10px]">
                {assignments.length}
              </Badge>
            )}
          </TabsTrigger>
        </TabsList>

        <TabsContent value="modules" className="space-y-3 mt-4">
          {modules.length === 0 ? (
            <Card>
              <CardContent className="py-8 text-center text-muted-foreground">
                No modules yet. Content will appear once AI generation completes.
              </CardContent>
            </Card>
          ) : (
            modules
              .sort((a, b) => a.order_index - b.order_index)
              .map((mod, idx) => (
                <Card key={mod.id}>
                  <CardContent className="p-4">
                    <div className="flex items-center gap-3">
                      <span className="flex items-center justify-center rounded-full bg-brand/10 text-brand text-sm font-bold h-8 w-8">
                        {idx + 1}
                      </span>
                      <div className="flex-1">
                        <p className="font-medium">{mod.title}</p>
                        {mod.content_html && (
                          <p className="text-xs text-muted-foreground mt-0.5">
                            {mod.content_html.replace(/<[^>]*>/g, '').slice(0, 120)}...
                          </p>
                        )}
                      </div>
                    </div>
                  </CardContent>
                </Card>
              ))
          )}
        </TabsContent>

        <TabsContent value="assignments" className="mt-4">
          {assignments.length === 0 ? (
            <Card>
              <CardContent className="py-8 text-center text-muted-foreground">
                No assignments yet. Click "Assign" to send this course to trainees.
              </CardContent>
            </Card>
          ) : (
            <div className="rounded-lg border">
              <table className="w-full text-sm">
                <thead>
                  <tr className="border-b bg-muted/50">
                    <th className="text-left p-3 font-medium">Email</th>
                    <th className="text-left p-3 font-medium">Status</th>
                    <th className="text-left p-3 font-medium">Assigned</th>
                    <th className="text-left p-3 font-medium">Due</th>
                    <th className="text-left p-3 font-medium">Score</th>
                  </tr>
                </thead>
                <tbody>
                  {assignments.map((a) => (
                    <tr key={a.id} className="border-b last:border-0">
                      <td className="p-3">{a.email}</td>
                      <td className="p-3">{getStatusBadge(a.status)}</td>
                      <td className="p-3 text-muted-foreground">
                        {new Date(a.assigned_at).toLocaleDateString()}
                      </td>
                      <td className="p-3 text-muted-foreground">
                        {a.due_date ? new Date(a.due_date).toLocaleDateString() : '—'}
                      </td>
                      <td className="p-3">
                        {a.score != null ? `${a.score}%` : '—'}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </TabsContent>
      </Tabs>

      {/* Assign dialog */}
      <Dialog open={assignOpen} onOpenChange={setAssignOpen}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>Assign Training</DialogTitle>
            <DialogDescription>
              Send this course to a trainee via email. They'll receive a unique access link.
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-4 py-2">
            <div className="space-y-2">
              <Label htmlFor="assign-email">Trainee Email</Label>
              <Input
                id="assign-email"
                type="email"
                placeholder="trainee@company.com"
                value={assignEmail}
                onChange={(e) => setAssignEmail(e.target.value)}
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="assign-due">Due Date (optional)</Label>
              <Input
                id="assign-due"
                type="date"
                value={assignDue}
                onChange={(e) => setAssignDue(e.target.value)}
              />
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setAssignOpen(false)} disabled={assigning}>
              Cancel
            </Button>
            <Button onClick={handleAssign} disabled={assigning || !assignEmail.trim()}>
              {assigning ? (
                <Loader2 className="h-4 w-4 mr-2 animate-spin" />
              ) : (
                <Send className="h-4 w-4 mr-2" />
              )}
              {assigning ? 'Assigning...' : 'Assign'}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
