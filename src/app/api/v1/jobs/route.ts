import { NextRequest, NextResponse } from 'next/server';
import { createServerClient } from '@/lib/supabase/server';
import { inngest } from '@/inngest/client';
import { startJobSchema } from '@/lib/schemas';

export async function GET(request: NextRequest) {
  const supabase = await createServerClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

  const searchParams = request.nextUrl.searchParams;
  const documentId = searchParams.get('document_id');
  const jobId = searchParams.get('job_id');

  let query = supabase.from('jobs').select('*, job_steps(*)');
  if (jobId) {
    query = query.eq('id', jobId);
  } else if (documentId) {
    query = query.eq('document_id', documentId);
  }

  const { data, error } = await query.order('created_at', { ascending: false });

  if (error)
    return NextResponse.json({ error: error.message }, { status: 500 });

  return NextResponse.json({ data });
}

export async function POST(request: NextRequest) {
  const supabase = await createServerClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

  const body = await request.json();
  const parsed = startJobSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: 'Validation failed', details: parsed.error.flatten() },
      { status: 400 }
    );
  }

  // Verify document exists and user has access
  const { data: doc } = await supabase
    .from('documents')
    .select('id, org_id')
    .eq('id', parsed.data.document_id)
    .single();

  if (!doc) {
    return NextResponse.json({ error: 'Document not found' }, { status: 404 });
  }

  // Check for existing active jobs
  const { data: activeJobs } = await supabase
    .from('jobs')
    .select('id')
    .eq('document_id', doc.id)
    .in('status', ['pending', 'running']);

  if (activeJobs && activeJobs.length > 0) {
    return NextResponse.json(
      { error: 'Document already has an active job' },
      { status: 409 }
    );
  }

  // Create job record
  const { data: job, error } = await supabase
    .from('jobs')
    .insert({
      document_id: doc.id,
      org_id: doc.org_id,
      kind: parsed.data.kind,
      status: 'pending',
      created_by: user.id,
      progress: { totalSections: 0, completedSections: 0, chapters: {} },
    })
    .select()
    .single();

  if (error)
    return NextResponse.json({ error: error.message }, { status: 500 });

  // Trigger the appropriate Inngest function
  const eventMap: Record<string, string> = {
    plan: 'document/plan.requested',
    generate: 'document/generate.requested',
    review: 'document/review.requested',
    extract_template: 'document/template.extract',
  };

  const eventName = eventMap[parsed.data.kind];
  if (eventName) {
    await inngest.send({
      name: eventName,
      data: {
        documentId: doc.id,
        jobId: job.id,
        orgId: doc.org_id,
        userId: user.id,
      },
    });
  }

  return NextResponse.json({ data: job }, { status: 201 });
}
