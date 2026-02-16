import { NextRequest, NextResponse } from 'next/server';
import { createServerClient } from '@/lib/supabase/server';
import { z } from 'zod';
import { inngest } from '@/inngest/client';

const jobActionSchema = z.object({
  action: z.literal('cancel'),
});

export async function GET(
  _request: NextRequest,
  { params }: { params: Promise<{ jobId: string }> }
) {
  try {
    const { jobId } = await params;
    const supabase = await createServerClient();
    const {
      data: { user },
    } = await supabase.auth.getUser();
    if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

    const { data: job, error } = await supabase
      .from('jobs')
      .select('*, job_steps(*)')
      .eq('id', jobId)
      .single();

    if (error || !job) {
      return NextResponse.json({ error: 'Job not found' }, { status: 404 });
    }

    // Calculate progress summary
    const steps = (job.job_steps as Array<{ status: string }>) ?? [];
    const totalSteps = steps.length;
    const completedSteps = steps.filter((s) => s.status === 'completed').length;
    const failedSteps = steps.filter((s) => s.status === 'failed').length;
    const runningSteps = steps.filter((s) => s.status === 'running').length;

    return NextResponse.json({
      data: {
        ...job,
        progress_summary: {
          total_steps: totalSteps,
          completed_steps: completedSteps,
          failed_steps: failedSteps,
          running_steps: runningSteps,
          percent_complete: totalSteps > 0 ? Math.round((completedSteps / totalSteps) * 100) : 0,
        },
      },
    });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : 'Internal server error' },
      { status: 500 }
    );
  }
}

export async function POST(
  request: NextRequest,
  { params }: { params: Promise<{ jobId: string }> }
) {
  try {
    const { jobId } = await params;
    const supabase = await createServerClient();
    const {
      data: { user },
    } = await supabase.auth.getUser();
    if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

    const body = await request.json();
    const parsed = jobActionSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: 'Validation failed', details: parsed.error.flatten() },
        { status: 400 }
      );
    }

    // Verify job exists and is in a cancellable state
    const { data: existingJob } = await supabase
      .from('jobs')
      .select('id, status, document_id, org_id')
      .eq('id', jobId)
      .single();

    if (!existingJob) {
      return NextResponse.json({ error: 'Job not found' }, { status: 404 });
    }

    if (!['pending', 'running'].includes(existingJob.status)) {
      return NextResponse.json(
        { error: `Cannot cancel job with status '${existingJob.status}'` },
        { status: 409 }
      );
    }

    // Cancel the job
    const { data, error } = await supabase
      .from('jobs')
      .update({
        status: 'cancelled',
        completed_at: new Date().toISOString(),
        updated_at: new Date().toISOString(),
      })
      .eq('id', jobId)
      .select()
      .single();

    if (error) return NextResponse.json({ error: error.message }, { status: 500 });

    // Also cancel any pending/running job steps
    await supabase
      .from('job_steps')
      .update({
        status: 'failed',
        failure_reason: 'Job cancelled by user',
        updated_at: new Date().toISOString(),
      })
      .eq('job_id', jobId)
      .in('status', ['pending', 'running']);

    // Send cancel event to Inngest so running functions stop
    try {
      await inngest.send({
        name: 'document/job.cancelled',
        data: {
          jobId,
          documentId: existingJob.document_id,
          orgId: existingJob.org_id,
        },
      });
    } catch {
      // Cancellation must succeed even if Inngest event fails
    }

    return NextResponse.json({ data });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : 'Internal server error' },
      { status: 500 }
    );
  }
}
