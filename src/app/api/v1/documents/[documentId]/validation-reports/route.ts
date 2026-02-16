import { NextRequest, NextResponse } from 'next/server';
import { createServerClient } from '@/lib/supabase/server';

interface SaveReportBody {
  name?: string;
  checks_run: string[];
  document_level: unknown[];
  per_section: unknown[];
  error_count: number;
  warning_count: number;
  passed_count: number;
  token_usage?: { promptTokens: number; completionTokens: number } | null;
}

export async function POST(
  request: NextRequest,
  { params }: { params: Promise<{ documentId: string }> }
) {
  const { documentId } = await params;
  const supabase = await createServerClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user)
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

  const body: SaveReportBody = await request.json();

  // Look up org_id from the document
  const { data: doc } = await supabase
    .from('documents')
    .select('org_id')
    .eq('id', documentId)
    .single();

  if (!doc)
    return NextResponse.json({ error: 'Document not found' }, { status: 404 });

  const { data, error } = await supabase
    .from('validation_reports')
    .insert({
      document_id: documentId,
      org_id: doc.org_id,
      name: body.name ?? null,
      checks_run: body.checks_run,
      document_level: JSON.stringify(body.document_level),
      per_section: JSON.stringify(body.per_section),
      error_count: body.error_count,
      warning_count: body.warning_count,
      passed_count: body.passed_count,
      token_usage: body.token_usage ? JSON.stringify(body.token_usage) : null,
      created_by: user.id,
    })
    .select()
    .single();

  if (error) {
    // Table may not exist yet if migration hasn't been applied
    if (error.code === 'PGRST205') {
      console.warn('validation_reports table not found — run migration 00002_validation_reports.sql');
      return NextResponse.json({ error: 'Validation reports table not set up yet. Please apply the database migration.' }, { status: 503 });
    }
    return NextResponse.json({ error: error.message }, { status: 500 });
  }

  return NextResponse.json({ data });
}

export async function GET(
  _request: NextRequest,
  { params }: { params: Promise<{ documentId: string }> }
) {
  try {
    const { documentId } = await params;
    const supabase = await createServerClient();
    const {
      data: { user },
    } = await supabase.auth.getUser();
    if (!user)
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

    const { data, error } = await supabase
      .from('validation_reports')
      .select('id, created_at, name, checks_run, error_count, warning_count, passed_count, token_usage, document_level, per_section')
      .eq('document_id', documentId)
      .order('created_at', { ascending: false })
      .limit(20);

    if (error) {
      // Table may not exist yet if migration hasn't been applied
      if (error.code === 'PGRST205') {
        return NextResponse.json({ data: [] });
      }
      console.error('Validation reports GET error:', error);
      return NextResponse.json({ error: error.message }, { status: 500 });
    }

    return NextResponse.json({ data: data ?? [] });
  } catch (err) {
    console.error('Validation reports GET exception:', err);
    return NextResponse.json(
      { error: err instanceof Error ? err.message : 'Internal server error' },
      { status: 500 }
    );
  }
}
