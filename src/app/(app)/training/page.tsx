'use client';

import { useState, useEffect } from 'react';
import Link from 'next/link';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Progress } from '@/components/ui/progress';
import {
  GraduationCap,
  BookOpen,
  Users,
  TrendingUp,
  Plus,
  Clock,
  CheckCircle,
  AlertTriangle,
} from 'lucide-react';

interface TrainingStats {
  total_courses: number;
  active_courses: number;
  total_assignments: number;
  completed_assignments: number;
  overdue_assignments: number;
  avg_score: number;
}

interface CourseOverview {
  id: string;
  title: string;
  description: string | null;
  policy_domain: string | null;
  duration_minutes: number;
  is_active: boolean;
  assignment_count: number;
  completion_rate: number;
}

export default function TrainingPage() {
  const [stats, setStats] = useState<TrainingStats | null>(null);
  const [courses, setCourses] = useState<CourseOverview[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    async function load() {
      try {
        const [statsRes, coursesRes] = await Promise.all([
          fetch('/api/v1/training/courses?stats=true'),
          fetch('/api/v1/training/courses'),
        ]);
        if (statsRes.ok) {
          const data = await statsRes.json();
          setStats(data.stats ?? null);
        }
        if (coursesRes.ok) {
          const data = await coursesRes.json();
          setCourses(data.data ?? []);
        }
      } catch {
        // non-critical
      } finally {
        setLoading(false);
      }
    }
    load();
  }, []);

  const completionRate = stats
    ? stats.total_assignments > 0
      ? Math.round((stats.completed_assignments / stats.total_assignments) * 100)
      : 0
    : 0;

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold tracking-tight">Training</h1>
          <p className="text-muted-foreground">
            Compliance training management and tracking.
          </p>
        </div>
        <Link href="/training/courses">
          <Button>
            <Plus className="h-4 w-4 mr-2" />
            New Course
          </Button>
        </Link>
      </div>

      {/* Stats */}
      <div className="grid gap-4 grid-cols-2 md:grid-cols-4">
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium text-muted-foreground">
              Active Courses
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="flex items-center gap-2">
              <BookOpen className="h-5 w-5 text-brand" />
              <span className="text-2xl font-bold">
                {loading ? '...' : stats?.active_courses ?? 0}
              </span>
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium text-muted-foreground">
              Assignments
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="flex items-center gap-2">
              <Users className="h-5 w-5 text-blue-500" />
              <span className="text-2xl font-bold">
                {loading ? '...' : stats?.total_assignments ?? 0}
              </span>
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium text-muted-foreground">
              Completion Rate
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="flex items-center gap-2">
              <TrendingUp className="h-5 w-5 text-green-500" />
              <span className="text-2xl font-bold">
                {loading ? '...' : `${completionRate}%`}
              </span>
            </div>
            <Progress value={completionRate} className="h-1.5 mt-2" />
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium text-muted-foreground">
              Overdue
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="flex items-center gap-2">
              <AlertTriangle className="h-5 w-5 text-destructive" />
              <span className="text-2xl font-bold">
                {loading ? '...' : stats?.overdue_assignments ?? 0}
              </span>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Recent courses */}
      <div>
        <div className="flex items-center justify-between mb-3">
          <h2 className="text-lg font-semibold">Courses</h2>
          <Link href="/training/courses">
            <Button variant="ghost" size="sm">View all</Button>
          </Link>
        </div>

        {loading ? (
          <p className="text-muted-foreground text-center py-8">Loading...</p>
        ) : courses.length === 0 ? (
          <Card>
            <CardContent className="py-12 text-center">
              <GraduationCap className="h-12 w-12 mx-auto text-muted-foreground/30 mb-4" />
              <p className="text-lg font-medium">No courses yet</p>
              <p className="text-sm text-muted-foreground mt-1 mb-4">
                Create your first compliance training course from a policy domain.
              </p>
              <Link href="/training/courses">
                <Button>
                  <Plus className="h-4 w-4 mr-2" />
                  Create Course
                </Button>
              </Link>
            </CardContent>
          </Card>
        ) : (
          <div className="grid gap-4 grid-cols-1 md:grid-cols-2 lg:grid-cols-3">
            {courses.slice(0, 6).map((course) => (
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
                      <span className="flex items-center gap-1">
                        <Users className="h-3 w-3" />
                        {course.assignment_count} assigned
                      </span>
                      <span className="flex items-center gap-1">
                        <CheckCircle className="h-3 w-3" />
                        {Math.round(course.completion_rate)}%
                      </span>
                    </div>
                  </CardContent>
                </Card>
              </Link>
            ))}
          </div>
        )}
      </div>

      {/* Quick links */}
      <div className="grid gap-4 grid-cols-1 md:grid-cols-3">
        <Link href="/training/courses" className="block rounded-lg border p-4 hover:bg-muted/50 transition-colors">
          <h3 className="font-semibold">Course Library</h3>
          <p className="text-sm text-muted-foreground mt-1">
            Browse and manage all compliance training courses.
          </p>
        </Link>
        <Link href="/training/assignments" className="block rounded-lg border p-4 hover:bg-muted/50 transition-colors">
          <h3 className="font-semibold">Assignments</h3>
          <p className="text-sm text-muted-foreground mt-1">
            Track trainee assignments, progress, and scores.
          </p>
        </Link>
        <Link href="/training/courses" className="block rounded-lg border p-4 hover:bg-muted/50 transition-colors">
          <h3 className="font-semibold">Generate Course</h3>
          <p className="text-sm text-muted-foreground mt-1">
            AI-generate training content from a policy domain.
          </p>
        </Link>
      </div>
    </div>
  );
}
