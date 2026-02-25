import { NextRequest, NextResponse } from 'next/server';
import { createServerClient } from '@/lib/supabase/server';
import { createAdminClient } from '@/lib/supabase/admin';
import { bulkSaveSchema } from '@/lib/schemas';
import { unauthorized, notFound, badRequest, serverError } from '@/lib/utils/api-errors';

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
    const parsed = bulkSaveSchema.safeParse(body);
    if (!parsed.success) {
      return badRequest('Validation failed', parsed.error.flatten());
    }

    const { sections, editSource } = parsed.data;

    // Use admin client to bypass RLS for DB operations
    const admin = createAdminClient();

    // Fetch document to get org_id and project_id
    const { data: doc } = await admin
      .from('documents')
      .select('org_id, project_id')
      .eq('id', documentId)
      .single();

    if (!doc) {
      return notFound('Document');
    }

    // Fetch ALL sections for this document (needed for validation + orphan cleanup)
    const sectionIds = sections.map((s) => s.sectionId);
    const { data: allDocSections } = await admin
      .from('document_sections')
      .select('id')
      .eq('document_id', documentId);

    const allDocIds = new Set((allDocSections ?? []).map((s) => s.id));
    const invalidIds = sectionIds.filter((id) => !allDocIds.has(id));
    if (invalidIds.length > 0) {
      return notFound(`Sections: ${invalidIds.join(', ')}`);
    }

    // Insert all new versions
    // Note: section_versions has no document_id, content_html, or version_number columns
    const inserts = sections.map((s) => ({
      section_id: s.sectionId,
      org_id: doc.org_id,
      project_id: doc.project_id,
      content: s.content,
      edit_source: editSource,
    }));

    const { data: newVersions, error: insertError } = await (admin
      .from('section_versions') as any)
      .insert(inserts)
      .select();

    if (insertError || !newVersions) {
      return serverError(insertError ?? new Error('Failed to create versions'), 'Bulk save insert failed');
    }

    // Update active_version_id for each section
    const now = new Date().toISOString();
    for (const version of newVersions) {
      await admin
        .from('document_sections')
        .update({ active_version_id: version.id, updated_at: now })
        .eq('id', version.section_id)
        .eq('document_id', documentId);
    }

    // Delete sections that exist in DB but were removed from the editor
    const savedIds = new Set(sectionIds);
    const orphanIds = (allDocSections ?? [])
      .map((s) => s.id)
      .filter((id) => !savedIds.has(id));

    if (orphanIds.length > 0) {
      // Delete versions first (no FK cascade in Supabase)
      await admin
        .from('section_versions')
        .delete()
        .in('section_id', orphanIds);

      // Unlink children
      await admin
        .from('document_sections')
        .update({ parent_section_id: null })
        .in('parent_section_id', orphanIds);

      // Delete the orphan sections
      await admin
        .from('document_sections')
        .delete()
        .in('id', orphanIds);
    }

    // Set document status to draft, increment version, and update timestamp
    try {
      const { data: currentDoc }: any = await admin
        .from('documents' as any)
        .select('version')
        .eq('id', documentId)
        .single();
      const nextVersion = ((currentDoc?.version as number) || 1) + 1;
      await admin
        .from('documents' as any)
        .update({ updated_at: now, status: 'draft', version: nextVersion })
        .eq('id', documentId);
    } catch {
      // non-blocking — status/version columns may not exist if migration 00015 not applied
    }

    return NextResponse.json({
      data: {
        saved: newVersions.length,
        versions: newVersions,
      },
    });
  } catch (err) {
    return serverError(err, 'Bulk save failed');
  }
}
