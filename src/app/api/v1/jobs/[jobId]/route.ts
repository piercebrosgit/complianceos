import { NextRequest, NextResponse } from 'next/server';
import { createServerClient } from '@/lib/supabase/server';
import { z } from 'zod';
import { inngest } from '@/inngest/client';
import { unauthorized, notFound, badRequest, conflict, serverError } from '@/lib/utils/api-errors';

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
    if (!user) return unauthorized();

    const { data: job, error } = await supabase
      .from('jobs')
      .select('*, job_steps(*)')
      .eq('id', jobId)
      .single();

    if (error || !job) {
      return notFound('Job');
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
    return serverError(err, "GET job detail failed");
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
    if (!user) return unauthorized();

    const body = await request.json();
    const parsed = jobActionSchema.safeParse(body);
    if (!parsed.success) {
      return badRequest('Validation failed', parsed.error.flatten());
    }

    // Verify job exists and is in a cancellable state
    const { data: existingJob } = await supabase
      .from('jobs')
      .select('id, status, document_id, org_id')
      .eq('id', jobId)
      .single();

    if (!existingJob) {
      return notFound('Job');
    }

    if (!['pending', 'running'].includes(existingJob.status)) {
      return conflict(`Cannot cancel job with status '${existingJob.status}'`);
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

    if (error) return serverError(error, "Cancel job failed");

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
    return serverError(err, "POST job action failed");
  }
}
