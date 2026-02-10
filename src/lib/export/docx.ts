import {
  Document,
  Paragraph,
  TextRun,
  HeadingLevel,
  Packer,
  AlignmentType,
} from 'docx';
import { resolveTokens } from './markdown';

interface Section {
  title: string;
  depth: number;
  content: string;
}

interface ExportOptions {
  title: string;
  facts?: Record<string, string>;
}

const depthToHeading: Record<number, (typeof HeadingLevel)[keyof typeof HeadingLevel]> = {
  0: HeadingLevel.HEADING_1,
  1: HeadingLevel.HEADING_2,
  2: HeadingLevel.HEADING_3,
  3: HeadingLevel.HEADING_4,
  4: HeadingLevel.HEADING_5,
  5: HeadingLevel.HEADING_6,
};

export async function exportToDocx(
  sections: Section[],
  options: ExportOptions
): Promise<Buffer> {
  const children: Paragraph[] = [];

  // Title
  children.push(
    new Paragraph({
      text: options.title,
      heading: HeadingLevel.TITLE,
      alignment: AlignmentType.CENTER,
      spacing: { after: 400 },
    })
  );

  for (const section of sections) {
    // Section heading
    children.push(
      new Paragraph({
        text: section.title,
        heading: depthToHeading[section.depth] ?? HeadingLevel.HEADING_6,
        spacing: { before: 240, after: 120 },
      })
    );

    // Section content - split into paragraphs
    let content = section.content;
    if (options.facts) {
      content = resolveTokens(content, options.facts);
    }

    const paragraphs = content.split('\n\n');
    for (const para of paragraphs) {
      if (para.trim()) {
        children.push(
          new Paragraph({
            children: [new TextRun({ text: para.trim() })],
            spacing: { after: 120 },
          })
        );
      }
    }
  }

  const doc = new Document({
    sections: [{ children }],
  });

  return Buffer.from(await Packer.toBuffer(doc));
}
