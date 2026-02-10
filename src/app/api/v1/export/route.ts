import { NextRequest, NextResponse } from 'next/server';
import { createServerClient } from '@/lib/supabase/server';
import { exportSchema } from '@/lib/schemas';

export async function POST(request: NextRequest) {
  try {
    const supabase = await createServerClient();
    const {
      data: { user },
    } = await supabase.auth.getUser();
    if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

    const body = await request.json();
    const parsed = exportSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: 'Validation failed', details: parsed.error.flatten() },
        { status: 400 }
      );
    }

    const { document_id, format } = parsed.data;

    // Verify document exists and user has access
    const { data: doc, error: docError } = await supabase
      .from('documents')
      .select('id, title, description, global_prompt, doc_type')
      .eq('id', document_id)
      .single();

    if (docError || !doc) {
      return NextResponse.json({ error: 'Document not found' }, { status: 404 });
    }

    // Fetch all sections with their active version content, ordered
    const { data: sections, error: sectionsError } = await supabase
      .from('document_sections')
      .select('id, title, depth, order_index, active_version_id, section_versions!document_sections_active_version_id_fkey(content, content_html)')
      .eq('document_id', document_id)
      .order('order_index', { ascending: true });

    if (sectionsError) {
      return NextResponse.json({ error: sectionsError.message }, { status: 500 });
    }

    // Build the markdown content from sections
    const markdownParts: string[] = [];
    markdownParts.push(`# ${doc.title}\n`);

    if (doc.description) {
      markdownParts.push(`${doc.description}\n`);
    }

    markdownParts.push('---\n');

    for (const section of sections ?? []) {
      // Use the correct heading depth (h2 for depth 0, h3 for depth 1, etc.)
      const headingLevel = Math.min(section.depth + 2, 6);
      const headingPrefix = '#'.repeat(headingLevel);
      markdownParts.push(`${headingPrefix} ${section.title}\n`);

      // Extract content from the active version
      const version = section.section_versions;
      if (version && !Array.isArray(version)) {
        markdownParts.push(`${version.content}\n`);
      } else if (Array.isArray(version) && version.length > 0) {
        markdownParts.push(`${version[0].content}\n`);
      }
    }

    const markdownContent = markdownParts.join('\n');

    if (format === 'markdown') {
      return new NextResponse(markdownContent, {
        status: 200,
        headers: {
          'Content-Type': 'text/markdown; charset=utf-8',
          'Content-Disposition': `attachment; filename="${encodeURIComponent(doc.title)}.md"`,
        },
      });
    }

    if (format === 'pdf' || format === 'docx') {
      // For PDF and DOCX, store the markdown in Supabase storage and return a download URL.
      // The actual conversion would be handled by a separate service or edge function.
      const timestamp = Date.now();
      const fileName = `exports/${document_id}/${timestamp}_${doc.title}.md`;

      const { error: uploadError } = await supabase.storage
        .from('documents')
        .upload(fileName, markdownContent, {
          contentType: 'text/markdown',
          upsert: true,
        });

      if (uploadError) {
        // If storage bucket doesn't exist or upload fails, return markdown as fallback
        // with a note about the format conversion
        return NextResponse.json({
          data: {
            format: 'markdown',
            content: markdownContent,
            note: `Export as ${format} requires document conversion service. Returning markdown content as fallback.`,
          },
        });
      }

      // Create a signed URL for download
      const { data: signedUrl } = await supabase.storage
        .from('documents')
        .createSignedUrl(fileName, 3600); // 1 hour expiry

      // Create a document version record
      const { data: membership } = await supabase
        .from('org_members')
        .select('org_id')
        .eq('user_id', user.id)
        .limit(1)
        .single();

      if (membership) {
        await supabase.from('document_versions').insert({
          document_id: document_id,
          org_id: membership.org_id,
          version_label: `${format}_export_${new Date().toISOString()}`,
          storage_path: fileName,
          created_by: user.id,
        });
      }

      return NextResponse.json({
        data: {
          format,
          download_url: signedUrl?.signedUrl ?? null,
          storage_path: fileName,
          note: `Markdown source uploaded. Full ${format} conversion requires a document conversion service.`,
        },
      });
    }

    return NextResponse.json({ error: 'Unsupported format' }, { status: 400 });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : 'Internal server error' },
      { status: 500 }
    );
  }
}
