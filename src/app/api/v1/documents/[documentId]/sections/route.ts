import { NextRequest, NextResponse } from 'next/server';
import { createServerClient } from '@/lib/supabase/server';
import { createSectionSchema, reorderSectionsSchema } from '@/lib/schemas';
import { unauthorized, notFound, badRequest, serverError } from '@/lib/utils/api-errors';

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
    if (!user) return unauthorized();

    // Verify document exists and user has access
    const { data: doc } = await supabase
      .from('documents')
      .select('id')
      .eq('id', documentId)
      .single();

    if (!doc) {
      return notFound('Document');
    }

    const { data, error } = await supabase
      .from('document_sections')
      .select('*, section_versions!fk_active_version(id, content, content_html, version_number)')
      .eq('document_id', documentId)
      .order('order_index', { ascending: true });

    if (error) return serverError(error, 'sections query failed');

    return NextResponse.json({ data });
  } catch (err) {
    return serverError(err);
  }
}

export async function POST(
  request: NextRequest,
  { params }: { params: Promise<{ documentId: string }> }
) {
  try {
    const { documentId } = await params;
    const supabase = await createServerClient();
    const {
      data: { user },
    } = await supabase.auth.getUser();
    if (!user) return unauthorized();

    const body = await request.json();
    const parsed = createSectionSchema.safeParse(body);
    if (!parsed.success) {
      return badRequest('Validation failed', parsed.error.flatten());
    }

    // Verify document exists and get org_id
    const { data: doc } = await supabase
      .from('documents')
      .select('id, org_id')
      .eq('id', documentId)
      .single();

    if (!doc) {
      return notFound('Document');
    }

    const { data, error } = await supabase
      .from('document_sections')
      .insert({
        document_id: documentId,
        org_id: doc.org_id,
        title: parsed.data.title,
        depth: parsed.data.depth,
        order_index: parsed.data.order_index,
        parent_section_id: parsed.data.parent_section_id ?? null,
        chapter_id: parsed.data.chapter_id ?? null,
        contract: parsed.data.contract ?? {},
        skeleton: parsed.data.skeleton ?? {},
        runtime_status: 'planned',
      })
      .select()
      .single();

    if (error) return serverError(error, 'sections query failed');

    return NextResponse.json({ data }, { status: 201 });
  } catch (err) {
    return serverError(err);
  }
}

export async function PUT(
  request: NextRequest,
  { params }: { params: Promise<{ documentId: string }> }
) {
  try {
    const { documentId } = await params;
    const supabase = await createServerClient();
    const {
      data: { user },
    } = await supabase.auth.getUser();
    if (!user) return unauthorized();

    const body = await request.json();
    const parsed = reorderSectionsSchema.safeParse(body);
    if (!parsed.success) {
      return badRequest('Validation failed', parsed.error.flatten());
    }

    // Verify document exists
    const { data: doc } = await supabase
      .from('documents')
      .select('id')
      .eq('id', documentId)
      .single();

    if (!doc) {
      return notFound('Document');
    }

    // Bulk update each section's order_index and parent_section_id
    const updates = parsed.data.sections.map((section) =>
      supabase
        .from('document_sections')
        .update({
          order_index: section.order_index,
          parent_section_id: section.parent_section_id ?? null,
          updated_at: new Date().toISOString(),
        })
        .eq('id', section.id)
        .eq('document_id', documentId)
    );

    const results = await Promise.all(updates);
    const failed = results.find((r) => r.error);
    if (failed?.error) {
      return serverError(failed.error, 'sections reorder failed');
    }

    // Fetch the updated sections
    const { data: sections, error } = await supabase
      .from('document_sections')
      .select('*')
      .eq('document_id', documentId)
      .order('order_index', { ascending: true });

    if (error) return serverError(error, 'sections query failed');

    return NextResponse.json({ data: sections });
  } catch (err) {
    return serverError(err);
  }
}
