import { NextRequest, NextResponse } from 'next/server';
import { createServerClient } from '@/lib/supabase/server';
import { addUrlSourceSchema, addNoteSourceSchema } from '@/lib/schemas';
import { z } from 'zod';

const deleteSourceBodySchema = z.object({
  source_id: z.string().uuid(),
});

const createSourceSchema = z.discriminatedUnion('type', [
  z.object({
    type: z.literal('url'),
    url: z.string().url('Invalid URL'),
    document_id: z.string().uuid().optional(),
    project_id: z.string().uuid().optional(),
  }),
  z.object({
    type: z.literal('note'),
    title: z.string().min(1).max(200),
    content: z.string().min(1).max(100000),
    document_id: z.string().uuid().optional(),
    project_id: z.string().uuid().optional(),
  }),
  z.object({
    type: z.literal('file'),
    file_name: z.string().min(1),
    file_type: z.string().min(1),
    file_size_bytes: z.number().int().positive(),
    storage_path: z.string().min(1),
    document_id: z.string().uuid().optional(),
    project_id: z.string().uuid().optional(),
  }),
]);

export async function GET(request: NextRequest) {
  try {
    const supabase = await createServerClient();
    const {
      data: { user },
    } = await supabase.auth.getUser();
    if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

    const searchParams = request.nextUrl.searchParams;
    const documentId = searchParams.get('document_id');
    const projectId = searchParams.get('project_id');

    let query = supabase.from('source_documents').select('*');

    if (documentId) {
      query = query.eq('document_id', documentId);
    } else if (projectId) {
      query = query.eq('project_id', projectId);
    } else {
      return NextResponse.json(
        { error: 'Either document_id or project_id query parameter is required' },
        { status: 400 }
      );
    }

    const { data, error } = await query.order('created_at', { ascending: false });

    if (error) return NextResponse.json({ error: error.message }, { status: 500 });

    return NextResponse.json({ data });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : 'Internal server error' },
      { status: 500 }
    );
  }
}

export async function POST(request: NextRequest) {
  try {
    const supabase = await createServerClient();
    const {
      data: { user },
    } = await supabase.auth.getUser();
    if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

    const body = await request.json();
    const parsed = createSourceSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: 'Validation failed', details: parsed.error.flatten() },
        { status: 400 }
      );
    }

    // Get user's org
    const { data: membership } = await supabase
      .from('org_members')
      .select('org_id')
      .eq('user_id', user.id)
      .limit(1)
      .single();

    if (!membership) {
      return NextResponse.json({ error: 'No organization found' }, { status: 400 });
    }

    // Generate a short ID for the source
    const sourceShortId = `src_${Date.now().toString(36)}`;

    if (parsed.data.type === 'url') {
      // Validate with the URL source schema for additional validation
      const urlParsed = addUrlSourceSchema.safeParse(parsed.data);
      if (!urlParsed.success) {
        return NextResponse.json(
          { error: 'Validation failed', details: urlParsed.error.flatten() },
          { status: 400 }
        );
      }

      const { data, error } = await supabase
        .from('source_documents')
        .insert({
          org_id: membership.org_id,
          document_id: parsed.data.document_id ?? null,
          project_id: parsed.data.project_id ?? null,
          file_name: parsed.data.url,
          file_type: 'url',
          file_size_bytes: 0,
          storage_path: parsed.data.url,
          source_short_id: sourceShortId,
          status: 'processing',
        })
        .select()
        .single();

      if (error) return NextResponse.json({ error: error.message }, { status: 500 });

      return NextResponse.json({ data }, { status: 201 });
    }

    if (parsed.data.type === 'note') {
      // Validate with the note source schema
      const noteParsed = addNoteSourceSchema.safeParse(parsed.data);
      if (!noteParsed.success) {
        return NextResponse.json(
          { error: 'Validation failed', details: noteParsed.error.flatten() },
          { status: 400 }
        );
      }

      const contentBytes = new TextEncoder().encode(parsed.data.content).length;

      const { data, error } = await supabase
        .from('source_documents')
        .insert({
          org_id: membership.org_id,
          document_id: parsed.data.document_id ?? null,
          project_id: parsed.data.project_id ?? null,
          file_name: parsed.data.title,
          file_type: 'note',
          file_size_bytes: contentBytes,
          storage_path: `notes/${sourceShortId}`,
          source_short_id: sourceShortId,
          summary: parsed.data.content.substring(0, 500),
          status: 'ready',
        })
        .select()
        .single();

      if (error) return NextResponse.json({ error: error.message }, { status: 500 });

      // Store the note content as a chunk directly
      await supabase.from('source_chunks').insert({
        source_document_id: data.id,
        org_id: membership.org_id,
        project_id: parsed.data.project_id ?? null,
        chunk_index: 0,
        content: parsed.data.content,
        content_sha256: await hashContent(parsed.data.content),
      });

      return NextResponse.json({ data }, { status: 201 });
    }

    if (parsed.data.type === 'file') {
      const { data, error } = await supabase
        .from('source_documents')
        .insert({
          org_id: membership.org_id,
          document_id: parsed.data.document_id ?? null,
          project_id: parsed.data.project_id ?? null,
          file_name: parsed.data.file_name,
          file_type: parsed.data.file_type,
          file_size_bytes: parsed.data.file_size_bytes,
          storage_path: parsed.data.storage_path,
          source_short_id: sourceShortId,
          status: 'processing',
        })
        .select()
        .single();

      if (error) return NextResponse.json({ error: error.message }, { status: 500 });

      return NextResponse.json({ data }, { status: 201 });
    }

    return NextResponse.json({ error: 'Invalid source type' }, { status: 400 });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : 'Internal server error' },
      { status: 500 }
    );
  }
}

export async function DELETE(request: NextRequest) {
  try {
    const supabase = await createServerClient();
    const {
      data: { user },
    } = await supabase.auth.getUser();
    if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

    const body = await request.json();
    const parsed = deleteSourceBodySchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: 'Validation failed', details: parsed.error.flatten() },
        { status: 400 }
      );
    }

    // Verify source exists
    const { data: existing } = await supabase
      .from('source_documents')
      .select('id, storage_path, file_type')
      .eq('id', parsed.data.source_id)
      .single();

    if (!existing) {
      return NextResponse.json({ error: 'Source not found' }, { status: 404 });
    }

    // Delete associated chunks first
    await supabase
      .from('source_chunks')
      .delete()
      .eq('source_document_id', parsed.data.source_id);

    // Delete the source document record
    const { error } = await supabase
      .from('source_documents')
      .delete()
      .eq('id', parsed.data.source_id);

    if (error) return NextResponse.json({ error: error.message }, { status: 500 });

    // Attempt to delete the file from storage if it was an uploaded file
    if (existing.file_type !== 'url' && existing.file_type !== 'note') {
      await supabase.storage.from('sources').remove([existing.storage_path]);
    }

    return NextResponse.json({ data: { id: parsed.data.source_id, deleted: true } });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : 'Internal server error' },
      { status: 500 }
    );
  }
}

async function hashContent(content: string): Promise<string> {
  const encoder = new TextEncoder();
  const data = encoder.encode(content);
  const hashBuffer = await crypto.subtle.digest('SHA-256', data);
  const hashArray = Array.from(new Uint8Array(hashBuffer));
  return hashArray.map((b) => b.toString(16).padStart(2, '0')).join('');
}
