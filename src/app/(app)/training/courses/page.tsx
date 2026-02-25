'use client';

import { useState, useEffect } from 'react';
import Link from 'next/link';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Input } from '@/components/ui/input';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogFooter,
} from '@/components/ui/dialog';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import {
  Plus,
  Search,
  Clock,
  Users,
  CheckCircle,
  Loader2,
  Sparkles,
} from 'lucide-react';
import { toast } from 'sonner';
import { POLICY_TEMPLATES } from '@/lib/grc/config/policy-templates';

interface Course {
  id: string;
  title: string;
  description: string | null;
  policy_domain: string | null;
  content_type: string;
  duration_minutes: number;
  passing_score: number;
  is_active: boolean;
  created_at: string;
  module_count?: number;
  assignment_count?: number;
  completion_rate?: number;
}

export default function CoursesPage() {
  const [courses, setCourses] = useState<Course[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [createOpen, setCreateOpen] = useState(false);
  const [creating, setCreating] = useState(false);

  // Create form state
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [domain, setDomain] = useState('');
  const [generateContent, setGenerateContent] = useState(true);

  useEffect(() => {
    fetchCourses();
  }, []);

  async function fetchCourses() {
    try {
      const res = await fetch('/api/v1/training/courses');
      if (res.ok) {
        const data = await res.json();
        setCourses(data.data ?? []);
      }
    } catch {
      // non-critical
    } finally {
      setLoading(false);
    }
  }

  const filtered = search
    ? courses.filter(
        (c) =>
          c.title.toLowerCase().includes(search.toLowerCase()) ||
          (c.description ?? '').toLowerCase().includes(search.toLowerCase()) ||
          (c.policy_domain ?? '').toLowerCase().includes(search.toLowerCase())
      )
    : courses;

  async function handleCreate() {
    if (!title.trim()) {
      toast.error('Please enter a course title.');
      return;
    }
    setCreating(true);
    try {
      const res = await fetch('/api/v1/training/courses', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          title,
          description,
          policy_domain: domain || null,
        }),
      });
      if (!res.ok) {
        const err = await res.json().catch(() => ({}));
        throw new Error(err.error || 'Failed to create course');
      }
      const { data } = await res.json();

      // Optionally trigger AI generation
      if (generateContent && domain && data?.id) {
        fetch('/api/v1/training/generate', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ course_id: data.id, policy_domain: domain }),
        }).catch(() => {});
        toast.success('Course created — generating content...');
      } else {
        toast.success('Course created.');
      }

      setCreateOpen(false);
      setTitle('');
      setDescription('');
      setDomain('');
      fetchCourses();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Failed to create course');
    } finally {
      setCreating(false);
    }
  }

  // Auto-fill title when domain is selected
  function handleDomainChange(value: string) {
    setDomain(value);
    const tmpl = POLICY_TEMPLATES.find((t) => t.domain === value);
    if (tmpl && !title) {
      setTitle(`${tmpl.display_name} Training`);
    }
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold tracking-tight">Courses</h1>
          <p className="text-muted-foreground">
            Manage compliance training courses.
          </p>
        </div>
        <Button onClick={() => setCreateOpen(true)}>
          <Plus className="h-4 w-4 mr-2" />
          Create Course
        </Button>
      </div>

      <div className="relative max-w-md">
        <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
        <Input
          placeholder="Search courses..."
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          className="pl-10 min-h-[48px]"
        />
      </div>

      {loading ? (
        <p className="text-muted-foreground text-center py-8">Loading...</p>
      ) : filtered.length === 0 ? (
        <p className="text-muted-foreground text-center py-8">
          {search ? 'No courses match your search.' : 'No courses yet. Create one to get started.'}
        </p>
      ) : (
        <div className="grid gap-4 grid-cols-1 md:grid-cols-2 lg:grid-cols-3">
          {filtered.map((course) => (
            <Link key={course.id} href={`/training/courses/${course.id}`}>
              <Card className="h-full hover:border-brand transition-colors cursor-pointer">
                <CardHeader className="pb-2">
                  <div className="flex items-start justify-between gap-2">
                    <CardTitle className="text-base leading-tight">
                      {course.title}
                    </CardTitle>
                    <Badge variant={course.is_active ? 'default' : 'secondary'}>
                      {course.is_active ? 'Active' : 'Inactive'}
                    </Badge>
                  </div>
                </CardHeader>
                <CardContent>
                  {course.description && (
                    <p className="text-sm text-muted-foreground line-clamp-2 mb-3">
                      {course.description}
                    </p>
                  )}
                  <div className="flex items-center gap-4 text-xs text-muted-foreground">
                    <span className="flex items-center gap-1">
                      <Clock className="h-3 w-3" />
                      {course.duration_minutes}m
                    </span>
                    {course.policy_domain && (
                      <Badge variant="outline" className="text-xs">
                        {course.policy_domain.replace(/-/g, ' ')}
                      </Badge>
                    )}
                    <span className="flex items-center gap-1">
                      <Sparkles className="h-3 w-3" />
                      {course.content_type}
                    </span>
                  </div>
                </CardContent>
              </Card>
            </Link>
          ))}
        </div>
      )}

      {/* Create course dialog */}
      <Dialog open={createOpen} onOpenChange={setCreateOpen}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>Create Training Course</DialogTitle>
            <DialogDescription>
              Create a new compliance training course. Optionally generate content from a policy domain using AI.
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-4 py-2">
            <div className="space-y-2">
              <Label htmlFor="course-domain">Policy Domain (optional)</Label>
              <Select value={domain} onValueChange={handleDomainChange}>
                <SelectTrigger id="course-domain">
                  <SelectValue placeholder="Select a domain for AI generation..." />
                </SelectTrigger>
                <SelectContent>
                  {POLICY_TEMPLATES.map((t) => (
                    <SelectItem key={t.domain} value={t.domain}>
                      {t.display_name}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-2">
              <Label htmlFor="course-title">Title</Label>
              <Input
                id="course-title"
                placeholder="Course title..."
                value={title}
                onChange={(e) => setTitle(e.target.value)}
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="course-desc">Description</Label>
              <Textarea
                id="course-desc"
                placeholder="Brief course description..."
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                rows={3}
              />
            </div>
            {domain && (
              <div className="flex items-center gap-2">
                <input
                  type="checkbox"
                  id="generate-content"
                  checked={generateContent}
                  onChange={(e) => setGenerateContent(e.target.checked)}
                  className="rounded"
                />
                <Label htmlFor="generate-content" className="text-sm font-normal">
                  Generate content with AI from policy documents
                </Label>
              </div>
            )}
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setCreateOpen(false)} disabled={creating}>
              Cancel
            </Button>
            <Button onClick={handleCreate} disabled={creating || !title.trim()}>
              {creating ? (
                <Loader2 className="h-4 w-4 mr-2 animate-spin" />
              ) : (
                <Plus className="h-4 w-4 mr-2" />
              )}
              {creating ? 'Creating...' : 'Create Course'}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
