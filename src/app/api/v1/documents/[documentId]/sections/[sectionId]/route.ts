import { NextRequest, NextResponse } from 'next/server';
import { createServerClient } from '@/lib/supabase/server';
import { updateSectionSchema } from '@/lib/schemas';
import { logger } from '@/lib/utils/logger';

export async function GET(
  _request: NextRequest,
  { params }: { params: Promise<{ documentId: string; sectionId: string }> }
) {
  try {
    const { documentId, sectionId } = await params;
    const supabase = await createServerClient();
    const {
      data: { user },
    } = await supabase.auth.getUser();
    if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

    // Fetch the section with its active version content
    const { data: section, error } = await supabase
      .from('document_sections')
      .select('*, section_versions!document_sections_active_version_id_fkey(id, content, content_html, version_number, edit_source, cited_source_chunk_ids, cited_tokens, context_used, created_at)')
      .eq('id', sectionId)
      .eq('document_id', documentId)
      .single();

    if (error || !section) {
      if (error) {
        logger.error('GET section database error', { documentId, sectionId, message: error.message, code: (error as { code?: string }).code });
      }
      return NextResponse.json({ error: 'Section not found' }, { status: 404 });
    }

    // Also fetch all versions for version history
    const { data: versions } = await supabase
      .from('section_versions')
      .select('id, version_number, edit_source, created_at, superseded')
      .eq('section_id', sectionId)
      .order('version_number', { ascending: false });

    return NextResponse.json({
      data: {
        ...section,
        version_history: versions ?? [],
      },
    });
  } catch (err) {
    logger.error('GET section failed', { error: err instanceof Error ? err.message : 'Unknown error' });
    return NextResponse.json(
      { error: err instanceof Error ? err.message : 'Internal server error' },
      { status: 500 }
    );
  }
}

export async function PATCH(
  request: NextRequest,
  { params }: { params: Promise<{ documentId: string; sectionId: string }> }
) {
  try {
    const { documentId, sectionId } = await params;
    const supabase = await createServerClient();
    const {
      data: { user },
    } = await supabase.auth.getUser();
    if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

    const body = await request.json();
    logger.info('PATCH section request', { documentId, sectionId, body });
    const parsed = updateSectionSchema.safeParse(body);
    if (!parsed.success) {
      logger.warn('PATCH section validation failed', {
        documentId,
        sectionId,
        received: body,
        details: parsed.error.flatten(),
      });
      return NextResponse.json(
        { error: 'Validation failed', details: parsed.error.flatten() },
        { status: 400 }
      );
    }

    // Verify section exists and belongs to the document
    const { data: existing } = await supabase
      .from('document_sections')
      .select('id')
      .eq('id', sectionId)
      .eq('document_id', documentId)
      .single();

    if (!existing) {
      return NextResponse.json({ error: 'Section not found' }, { status: 404 });
    }

    const updatePayload: Record<string, unknown> = {
      updated_at: new Date().toISOString(),
    };
    if (parsed.data.title !== undefined) updatePayload.title = parsed.data.title;
    if (parsed.data.order_index !== undefined) updatePayload.order_index = parsed.data.order_index;
    if (parsed.data.contract !== undefined) updatePayload.contract = parsed.data.contract;
    if (parsed.data.skeleton !== undefined) updatePayload.skeleton = parsed.data.skeleton;

    const { data, error } = await supabase
      .from('document_sections')
      .update(updatePayload)
      .eq('id', sectionId)
      .eq('document_id', documentId)
      .select()
      .single();

    if (error) {
      logger.error('PATCH section database error', { documentId, sectionId, message: error.message, code: (error as { code?: string }).code });
      return NextResponse.json({ error: error.message }, { status: 500 });
    }

    logger.info('Section updated', { documentId, sectionId });
    return NextResponse.json({ data });
  } catch (err) {
    logger.error('PATCH section failed', { error: err instanceof Error ? err.message : 'Unknown error' });
    return NextResponse.json(
      { error: err instanceof Error ? err.message : 'Internal server error' },
      { status: 500 }
    );
  }
}

export async function DELETE(
  _request: NextRequest,
  { params }: { params: Promise<{ documentId: string; sectionId: string }> }
) {
  try {
    const { documentId, sectionId } = await params;
    const supabase = await createServerClient();
    const {
      data: { user },
    } = await supabase.auth.getUser();
    if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

    // Verify section exists
    const { data: existing } = await supabase
      .from('document_sections')
      .select('id')
      .eq('id', sectionId)
      .eq('document_id', documentId)
      .single();

    if (!existing) {
      return NextResponse.json({ error: 'Section not found' }, { status: 404 });
    }

    // Delete section versions first
    await supabase
      .from('section_versions')
      .delete()
      .eq('section_id', sectionId);

    // Unlink child sections (set parent_section_id to null for children)
    await supabase
      .from('document_sections')
      .update({ parent_section_id: null })
      .eq('parent_section_id', sectionId)
      .eq('document_id', documentId);

    // Delete the section
    const { error } = await supabase
      .from('document_sections')
      .delete()
      .eq('id', sectionId)
      .eq('document_id', documentId);

    if (error) {
      logger.error('DELETE section database error', { documentId, sectionId, message: error.message, code: (error as { code?: string }).code });
      return NextResponse.json({ error: error.message }, { status: 500 });
    }

    logger.info('Section deleted', { documentId, sectionId });
    return NextResponse.json({ data: { id: sectionId, deleted: true } });
  } catch (err) {
    logger.error('DELETE section failed', { error: err instanceof Error ? err.message : 'Unknown error' });
    return NextResponse.json(
      { error: err instanceof Error ? err.message : 'Internal server error' },
      { status: 500 }
    );
  }
}
