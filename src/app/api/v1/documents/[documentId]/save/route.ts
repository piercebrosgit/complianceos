import { NextRequest, NextResponse } from 'next/server';
import { createServerClient } from '@/lib/supabase/server';
import { bulkSaveSchema } from '@/lib/schemas';
import { logger } from '@/lib/utils/logger';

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
    if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

    const body = await request.json();
    const parsed = bulkSaveSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: 'Validation failed', details: parsed.error.flatten() },
        { status: 400 }
      );
    }

    const { sections, editSource } = parsed.data;

    // Fetch document to get org_id
    const { data: doc } = await supabase
      .from('documents')
      .select('org_id')
      .eq('id', documentId)
      .single();

    if (!doc) {
      return NextResponse.json({ error: 'Document not found' }, { status: 404 });
    }

    // Verify all sections belong to this document
    const sectionIds = sections.map((s) => s.sectionId);
    const { data: existingSections } = await supabase
      .from('document_sections')
      .select('id')
      .eq('document_id', documentId)
      .in('id', sectionIds);

    const validIds = new Set((existingSections ?? []).map((s) => s.id));
    const invalidIds = sectionIds.filter((id) => !validIds.has(id));
    if (invalidIds.length > 0) {
      return NextResponse.json(
        { error: `Sections not found: ${invalidIds.join(', ')}` },
        { status: 404 }
      );
    }

    // Get current max version numbers for all sections in one query
    const { data: currentVersions } = await supabase
      .from('section_versions')
      .select('section_id, version_number')
      .in('section_id', sectionIds)
      .order('version_number', { ascending: false });

    const maxVersionMap = new Map<string, number>();
    for (const v of currentVersions ?? []) {
      if (!maxVersionMap.has(v.section_id)) {
        maxVersionMap.set(v.section_id, v.version_number);
      }
    }

    // Insert all new versions
    const inserts = sections.map((s) => ({
      section_id: s.sectionId,
      document_id: documentId,
      org_id: doc.org_id,
      content: s.content,
      content_html: s.contentHtml ?? null,
      edit_source: editSource,
      version_number: (maxVersionMap.get(s.sectionId) ?? 0) + 1,
    }));

    const { data: newVersions, error: insertError } = await supabase
      .from('section_versions')
      .insert(inserts)
      .select();

    if (insertError || !newVersions) {
      logger.error('Bulk save insert failed', { message: insertError?.message });
      return NextResponse.json(
        { error: insertError?.message ?? 'Failed to create versions' },
        { status: 500 }
      );
    }

    // Update active_version_id for each section
    const now = new Date().toISOString();
    for (const version of newVersions) {
      await supabase
        .from('document_sections')
        .update({ active_version_id: version.id, updated_at: now })
        .eq('id', version.section_id)
        .eq('document_id', documentId);
    }

    return NextResponse.json({
      data: {
        saved: newVersions.length,
        versions: newVersions,
      },
    });
  } catch (err) {
    logger.error('Bulk save failed', {
      error: err instanceof Error ? err.message : 'Unknown error',
    });
    return NextResponse.json(
      { error: err instanceof Error ? err.message : 'Internal server error' },
      { status: 500 }
    );
  }
}
