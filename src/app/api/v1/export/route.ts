import { NextRequest, NextResponse } from 'next/server';
import { createServerClient } from '@/lib/supabase/server';
import { exportSchema } from '@/lib/schemas';
import {
  Document as DocxDocument,
  Packer,
  Paragraph,
  TextRun,
  HeadingLevel,
} from 'docx';
import puppeteer from 'puppeteer';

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

    if (format === 'docx') {
      const docxSections: Paragraph[] = [];

      docxSections.push(
        new Paragraph({
          text: doc.title,
          heading: HeadingLevel.TITLE,
        })
      );

      if (doc.description) {
        docxSections.push(
          new Paragraph({
            children: [
              new TextRun({ text: doc.description, italics: true }),
            ],
          })
        );
      }

      for (const section of sections ?? []) {
        const depth = section.depth;
        const heading =
          depth === 0
            ? HeadingLevel.HEADING_1
            : depth === 1
              ? HeadingLevel.HEADING_2
              : HeadingLevel.HEADING_3;

        docxSections.push(
          new Paragraph({ text: section.title, heading })
        );

        const version = section.section_versions;
        const content = !Array.isArray(version)
          ? version?.content
          : version[0]?.content;

        if (content) {
          for (const line of content.split('\n')) {
            docxSections.push(
              new Paragraph({
                children: [new TextRun(line)],
              })
            );
          }
        }
      }

      const docxDoc = new DocxDocument({
        sections: [{ children: docxSections }],
      });

      const buffer = await Packer.toBuffer(docxDoc);

      return new NextResponse(new Uint8Array(buffer) as unknown as BodyInit, {
        status: 200,
        headers: {
          'Content-Type':
            'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
          'Content-Disposition': `attachment; filename="${encodeURIComponent(doc.title)}.docx"`,
        },
      });
    }

    if (format === 'pdf') {
      // Build simple HTML from sections
      const htmlParts: string[] = [
        '<!DOCTYPE html><html><head><meta charset="utf-8">',
        '<style>body{font-family:system-ui,sans-serif;max-width:800px;margin:40px auto;padding:0 20px;line-height:1.6;color:#1a1a1a}h1{border-bottom:2px solid #eee;padding-bottom:8px}h2,h3,h4{margin-top:1.5em}p{margin:0.8em 0}</style>',
        '</head><body>',
        `<h1>${escapeHtml(doc.title)}</h1>`,
      ];

      if (doc.description) {
        htmlParts.push(`<p><em>${escapeHtml(doc.description)}</em></p>`);
      }

      htmlParts.push('<hr>');

      for (const section of sections ?? []) {
        const headingLevel = Math.min(section.depth + 2, 6);
        htmlParts.push(
          `<h${headingLevel}>${escapeHtml(section.title)}</h${headingLevel}>`
        );

        const version = section.section_versions;
        const content = !Array.isArray(version)
          ? version?.content
          : version[0]?.content;

        if (content) {
          const paragraphs = content.split('\n\n');
          for (const p of paragraphs) {
            htmlParts.push(`<p>${escapeHtml(p).replace(/\n/g, '<br>')}</p>`);
          }
        }
      }

      htmlParts.push('</body></html>');
      const html = htmlParts.join('\n');

      const browser = await puppeteer.launch({
        headless: true,
        args: ['--no-sandbox', '--disable-setuid-sandbox'],
      });

      try {
        const page = await browser.newPage();
        await page.setContent(html, { waitUntil: 'networkidle0' });
        const pdfBuffer = await page.pdf({
          format: 'A4',
          margin: { top: '40px', bottom: '40px', left: '40px', right: '40px' },
          printBackground: true,
        });

        return new NextResponse(pdfBuffer as unknown as BodyInit, {
          status: 200,
          headers: {
            'Content-Type': 'application/pdf',
            'Content-Disposition': `attachment; filename="${encodeURIComponent(doc.title)}.pdf"`,
          },
        });
      } finally {
        await browser.close();
      }
    }

    return NextResponse.json({ error: 'Unsupported format' }, { status: 400 });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : 'Internal server error' },
      { status: 500 }
    );
  }
}

function escapeHtml(text: string): string {
  return text
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}
