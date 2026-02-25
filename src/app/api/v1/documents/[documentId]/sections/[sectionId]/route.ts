import { NextRequest, NextResponse } from 'next/server';
import { createServerClient } from '@/lib/supabase/server';
import { createAdminClient } from '@/lib/supabase/admin';
import { updateSectionSchema } from '@/lib/schemas';
import { logger } from '@/lib/utils/logger';
import { unauthorized, notFound, badRequest, serverError } from '@/lib/utils/api-errors';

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
    if (!user) return unauthorized();

    // Fetch the section with its active version content
    const { data: section, error } = await supabase
      .from('document_sections')
      .select('*, section_versions!fk_active_version(id, content, content_html, version_number, edit_source, cited_source_chunk_ids, cited_tokens, context_used, created_at)')
      .eq('id', sectionId)
      .eq('document_id', documentId)
      .single();

    if (error || !section) {
      if (error) {
        logger.error('GET section database error', { documentId, sectionId, message: error.message, code: (error as { code?: string }).code });
      }
      return notFound('Section');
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
    return serverError(err, 'GET section failed');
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
    if (!user) return unauthorized();

    const body = await request.json();
    logger.info('PATCH section request', { documentId, sectionId, body });

    // Version management fields (active_version_id, pending_version_id) bypass
    // the normal schema validation and use admin client to avoid RLS issues.
    const isVersionUpdate = 'active_version_id' in body || 'pending_version_id' in body;

    if (isVersionUpdate) {
      const admin = createAdminClient();

      // Verify section belongs to document
      const { data: existing }: any = await admin
        .from('document_sections' as any)
        .select('id')
        .eq('id', sectionId)
        .eq('document_id', documentId)
        .single();

      if (!existing) return notFound('Section');

      const versionUpdate: Record<string, unknown> = {
        updated_at: new Date().toISOString(),
      };
      if ('active_version_id' in body) versionUpdate.active_version_id = body.active_version_id;
      if ('pending_version_id' in body) versionUpdate.pending_version_id = body.pending_version_id;

      const { data, error }: any = await admin
        .from('document_sections' as any)
        .update(versionUpdate)
        .eq('id', sectionId)
        .select('id, active_version_id, pending_version_id')
        .single();

      if (error) return serverError(error, 'PATCH section version update failed');

      // When accepting an edit (active_version_id changed), set document to draft and increment version
      if ('active_version_id' in body && body.active_version_id) {
        try {
          const { data: currentDoc }: any = await admin
            .from('documents' as any)
            .select('version')
            .eq('id', documentId)
            .single();
          const nextVersion = ((currentDoc?.version as number) || 1) + 1;
          await admin
            .from('documents' as any)
            .update({ updated_at: new Date().toISOString(), status: 'draft', version: nextVersion })
            .eq('id', documentId);
        } catch {
          // non-blocking — status/version columns may not exist if migration 00015 not applied
        }
      }

      logger.info('Section version updated', { documentId, sectionId, versionUpdate });
      return NextResponse.json({ data });
    }

    const parsed = updateSectionSchema.safeParse(body);
    if (!parsed.success) {
      logger.warn('PATCH section validation failed', {
        documentId,
        sectionId,
        received: body,
        details: parsed.error.flatten(),
      });
      return badRequest('Validation failed', parsed.error.flatten());
    }

    // Verify section exists and belongs to the document
    const { data: existing } = await supabase
      .from('document_sections')
      .select('id')
      .eq('id', sectionId)
      .eq('document_id', documentId)
      .single();

    if (!existing) {
      return notFound('Section');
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
      return serverError(error, 'PATCH section database error');
    }

    logger.info('Section updated', { documentId, sectionId });
    return NextResponse.json({ data });
  } catch (err) {
    return serverError(err, 'PATCH section failed');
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
    if (!user) return unauthorized();

    // Verify section exists
    const { data: existing } = await supabase
      .from('document_sections')
      .select('id')
      .eq('id', sectionId)
      .eq('document_id', documentId)
      .single();

    if (!existing) {
      return notFound('Section');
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
      return serverError(error, 'DELETE section database error');
    }

    logger.info('Section deleted', { documentId, sectionId });
    return NextResponse.json({ data: { id: sectionId, deleted: true } });
  } catch (err) {
    return serverError(err, 'DELETE section failed');
  }
}
