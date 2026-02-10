import type { SupabaseClient } from '@supabase/supabase-js';

interface PdfExportOptions {
  title: string;
  includeTableOfContents?: boolean;
  pageSize?: 'A4' | 'Letter';
  margin?: { top: string; bottom: string; left: string; right: string };
}

export async function exportToPdf(
  supabase: SupabaseClient,
  documentId: string,
  options: PdfExportOptions
): Promise<Buffer> {
  const { title, pageSize = 'A4' } = options;

  // Fetch all sections with active version content
  const { data: sections } = await supabase
    .from('document_sections')
    .select('id, title, depth, order_index, active_version_id')
    .eq('document_id', documentId)
    .order('order_index');

  if (!sections || sections.length === 0) {
    throw new Error('No sections found for document');
  }

  // Fetch all active version content
  const versionIds = sections
    .map((s) => s.active_version_id)
    .filter(Boolean) as string[];

  const { data: versions } = await supabase
    .from('section_versions')
    .select('id, content_html')
    .in('id', versionIds);

  const versionMap = new Map(
    (versions ?? []).map((v) => [v.id, v.content_html])
  );

  // Build HTML document
  const htmlContent = buildPdfHtml(title, sections, versionMap, pageSize);

  // Use puppeteer for PDF generation (server-side only)
  const puppeteer = await import('puppeteer');
  const browser = await puppeteer.launch({
    headless: true,
    args: ['--no-sandbox', '--disable-setuid-sandbox'],
  });

  try {
    const page = await browser.newPage();
    await page.setContent(htmlContent, { waitUntil: 'networkidle0' });

    const pdfBuffer = await page.pdf({
      format: pageSize,
      printBackground: true,
      margin: options.margin ?? {
        top: '1in',
        bottom: '1in',
        left: '1in',
        right: '1in',
      },
      displayHeaderFooter: true,
      headerTemplate: `
        <div style="font-size: 9px; color: #888; width: 100%; text-align: center; padding: 0 1in;">
          ${title}
        </div>
      `,
      footerTemplate: `
        <div style="font-size: 9px; color: #888; width: 100%; text-align: center; padding: 0 1in;">
          Page <span class="pageNumber"></span> of <span class="totalPages"></span>
        </div>
      `,
    });

    return Buffer.from(pdfBuffer);
  } finally {
    await browser.close();
  }
}

function buildPdfHtml(
  title: string,
  sections: Array<{ title: string; depth: number; active_version_id: string | null }>,
  versionMap: Map<string, string | null>,
  _pageSize: string
): string {
  const bodyHtml = sections
    .map((section) => {
      const headingLevel = Math.min(section.depth + 1, 6);
      const content = section.active_version_id
        ? versionMap.get(section.active_version_id) ?? ''
        : '';

      return `
        <div class="section">
          <h${headingLevel}>${escapeHtml(section.title)}</h${headingLevel}>
          ${content}
        </div>
      `;
    })
    .join('\n');

  return `
    <!DOCTYPE html>
    <html>
    <head>
      <meta charset="utf-8">
      <style>
        body {
          font-family: 'Georgia', 'Times New Roman', serif;
          font-size: 12pt;
          line-height: 1.6;
          color: #1a1a1a;
          max-width: 100%;
        }
        .title-page {
          text-align: center;
          padding-top: 3in;
          page-break-after: always;
        }
        .title-page h1 {
          font-size: 28pt;
          margin-bottom: 0.5in;
        }
        .title-page .date {
          color: #666;
          font-size: 14pt;
        }
        h1 { font-size: 22pt; margin-top: 1in; page-break-before: always; }
        h1:first-child { page-break-before: auto; }
        h2 { font-size: 18pt; margin-top: 0.5in; }
        h3 { font-size: 14pt; margin-top: 0.3in; }
        h4, h5, h6 { font-size: 12pt; margin-top: 0.2in; }
        p { margin: 0.5em 0; text-align: justify; }
        blockquote {
          margin: 1em 0;
          padding-left: 1em;
          border-left: 3px solid #ccc;
          color: #555;
        }
        table {
          border-collapse: collapse;
          width: 100%;
          margin: 1em 0;
        }
        th, td {
          border: 1px solid #ccc;
          padding: 8px;
          text-align: left;
        }
        th { background: #f5f5f5; }
        code {
          font-family: 'Courier New', monospace;
          font-size: 10pt;
          background: #f5f5f5;
          padding: 2px 4px;
          border-radius: 3px;
        }
        pre {
          background: #f5f5f5;
          padding: 1em;
          border-radius: 5px;
          overflow-x: auto;
        }
        ul, ol { margin: 0.5em 0; padding-left: 1.5em; }
        .section { margin-bottom: 1em; }
      </style>
    </head>
    <body>
      <div class="title-page">
        <h1>${escapeHtml(title)}</h1>
        <p class="date">${new Date().toLocaleDateString('en-US', {
          year: 'numeric',
          month: 'long',
          day: 'numeric',
        })}</p>
      </div>
      ${bodyHtml}
    </body>
    </html>
  `;
}

function escapeHtml(text: string): string {
  return text
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}
