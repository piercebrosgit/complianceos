import { NextRequest, NextResponse } from 'next/server';
import { createServerClient } from '@/lib/supabase/server';
import { createSectionVersionSchema } from '@/lib/schemas';
import { logger } from '@/lib/utils/logger';

export async function POST(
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
    const parsed = createSectionVersionSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: 'Validation failed', details: parsed.error.flatten() },
        { status: 400 }
      );
    }

    // Fetch document to get org_id
    const { data: doc } = await supabase
      .from('documents')
      .select('org_id')
      .eq('id', documentId)
      .single();

    if (!doc) {
      return NextResponse.json({ error: 'Document not found' }, { status: 404 });
    }

    // Verify section belongs to this document
    const { data: section } = await supabase
      .from('document_sections')
      .select('id')
      .eq('id', sectionId)
      .eq('document_id', documentId)
      .single();

    if (!section) {
      return NextResponse.json({ error: 'Section not found' }, { status: 404 });
    }

    // Get current max version_number for this section
    const { data: maxRow } = await supabase
      .from('section_versions')
      .select('version_number')
      .eq('section_id', sectionId)
      .order('version_number', { ascending: false })
      .limit(1)
      .single();

    const nextVersion = (maxRow?.version_number ?? 0) + 1;

    // Insert new version
    const { data: newVersion, error: insertError } = await supabase
      .from('section_versions')
      .insert({
        section_id: sectionId,
        document_id: documentId,
        org_id: doc.org_id,
        content: parsed.data.content,
        content_html: parsed.data.content_html ?? null,
        edit_source: parsed.data.edit_source,
        version_number: nextVersion,
      })
      .select()
      .single();

    if (insertError || !newVersion) {
      logger.error('Create version failed', {
        sectionId,
        message: insertError?.message,
      });
      return NextResponse.json(
        { error: insertError?.message ?? 'Failed to create version' },
        { status: 500 }
      );
    }

    // Update active_version_id on the section
    const { error: updateError } = await supabase
      .from('document_sections')
      .update({ active_version_id: newVersion.id, updated_at: new Date().toISOString() })
      .eq('id', sectionId)
      .eq('document_id', documentId);

    if (updateError) {
      logger.error('Update active_version_id failed', {
        sectionId,
        message: updateError.message,
      });
    }

    return NextResponse.json({ data: newVersion });
  } catch (err) {
    logger.error('POST section version failed', {
      error: err instanceof Error ? err.message : 'Unknown error',
    });
    return NextResponse.json(
      { error: err instanceof Error ? err.message : 'Internal server error' },
      { status: 500 }
    );
  }
}
