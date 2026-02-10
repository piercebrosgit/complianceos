import { describe, it, expect, vi } from 'vitest';

const { mockPacker, mockDocument, mockParagraph } = vi.hoisted(() => {
  return {
    mockPacker: { toBuffer: vi.fn().mockResolvedValue(new ArrayBuffer(100)) },
    mockDocument: vi.fn(),
    mockParagraph: vi.fn(),
  };
});

vi.mock('docx', () => {
  class Document {
    constructor(opts: unknown) {
      mockDocument(opts);
    }
  }
  class Paragraph {
    constructor(opts: unknown) {
      mockParagraph(opts);
    }
  }
  class TextRun {
    constructor(_opts: unknown) {}
  }
  return {
    Document,
    Paragraph,
    TextRun,
    HeadingLevel: {
      TITLE: 'TITLE',
      HEADING_1: 'HEADING_1',
      HEADING_2: 'HEADING_2',
      HEADING_3: 'HEADING_3',
      HEADING_4: 'HEADING_4',
      HEADING_5: 'HEADING_5',
      HEADING_6: 'HEADING_6',
    },
    Packer: mockPacker,
    AlignmentType: {
      CENTER: 'CENTER',
      LEFT: 'LEFT',
    },
  };
});

import { exportToDocx } from '@/lib/export/docx';

describe('exportToDocx', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mockPacker.toBuffer.mockResolvedValue(new ArrayBuffer(100));
  });

  it('creates a document buffer', async () => {
    const result = await exportToDocx(
      [{ title: 'Intro', depth: 0, content: 'Hello world.' }],
      { title: 'Test Document' }
    );

    expect(result).toBeInstanceOf(Buffer);
    expect(mockPacker.toBuffer).toHaveBeenCalled();
  });

  it('creates document with sections', async () => {
    await exportToDocx(
      [{ title: 'Section 1', depth: 0, content: 'Content.' }],
      { title: 'My Document' }
    );

    expect(mockDocument).toHaveBeenCalledWith(
      expect.objectContaining({
        sections: expect.arrayContaining([
          expect.objectContaining({
            children: expect.any(Array),
          }),
        ]),
      })
    );
  });

  it('creates paragraphs for each section', async () => {
    await exportToDocx(
      [
        { title: 'Chapter 1', depth: 0, content: 'First chapter.' },
        { title: 'Section 1.1', depth: 1, content: 'First section.' },
      ],
      { title: 'Doc' }
    );

    // Paragraph should be called for: title + heading + content (per section)
    // Title(1) + Chapter heading(1) + Chapter content(1) + Section heading(1) + Section content(1) = 5
    expect(mockParagraph.mock.calls.length).toBeGreaterThanOrEqual(5);
  });

  it('handles empty sections', async () => {
    const result = await exportToDocx([], { title: 'Empty' });
    expect(result).toBeInstanceOf(Buffer);
  });

  it('handles multi-paragraph content', async () => {
    await exportToDocx(
      [{ title: 'Section', depth: 0, content: 'Paragraph one.\n\nParagraph two.\n\nParagraph three.' }],
      { title: 'Doc' }
    );

    // Should create separate paragraphs for double-newline-separated text
    // Title(1) + heading(1) + 3 content paragraphs = 5
    expect(mockParagraph.mock.calls.length).toBeGreaterThanOrEqual(5);
  });
});
