import { describe, it, expect } from 'vitest';
import { createSectionVersionSchema, bulkSaveSchema } from '@/lib/schemas';

describe('createSectionVersionSchema', () => {
  it('validates a minimal version', () => {
    const result = createSectionVersionSchema.safeParse({
      content: 'Hello world',
    });
    expect(result.success).toBe(true);
    if (result.success) {
      expect(result.data.content).toBe('Hello world');
      expect(result.data.edit_source).toBe('manual');
      expect(result.data.content_html).toBeUndefined();
    }
  });

  it('validates a full version with all fields', () => {
    const result = createSectionVersionSchema.safeParse({
      content: 'Updated content',
      content_html: '<p>Updated content</p>',
      edit_source: 'ai',
    });
    expect(result.success).toBe(true);
    if (result.success) {
      expect(result.data.edit_source).toBe('ai');
      expect(result.data.content_html).toBe('<p>Updated content</p>');
    }
  });

  it('rejects missing content', () => {
    const result = createSectionVersionSchema.safeParse({});
    expect(result.success).toBe(false);
  });

  it('rejects invalid edit_source', () => {
    const result = createSectionVersionSchema.safeParse({
      content: 'text',
      edit_source: 'import',
    });
    expect(result.success).toBe(false);
  });

  it('defaults edit_source to manual', () => {
    const result = createSectionVersionSchema.safeParse({
      content: 'text',
    });
    expect(result.success).toBe(true);
    if (result.success) {
      expect(result.data.edit_source).toBe('manual');
    }
  });
});

describe('bulkSaveSchema', () => {
  it('validates a bulk save with one section', () => {
    const result = bulkSaveSchema.safeParse({
      sections: [
        {
          sectionId: '550e8400-e29b-41d4-a716-446655440000',
          content: 'New content',
        },
      ],
    });
    expect(result.success).toBe(true);
    if (result.success) {
      expect(result.data.sections).toHaveLength(1);
      expect(result.data.editSource).toBe('manual');
    }
  });

  it('validates multiple sections with html', () => {
    const result = bulkSaveSchema.safeParse({
      sections: [
        {
          sectionId: '550e8400-e29b-41d4-a716-446655440000',
          content: 'Content 1',
          contentHtml: '<p>Content 1</p>',
        },
        {
          sectionId: '660e8400-e29b-41d4-a716-446655440001',
          content: 'Content 2',
          contentHtml: '<p>Content 2</p>',
        },
      ],
      editSource: 'ai',
    });
    expect(result.success).toBe(true);
    if (result.success) {
      expect(result.data.sections).toHaveLength(2);
      expect(result.data.editSource).toBe('ai');
    }
  });

  it('rejects empty sections array', () => {
    const result = bulkSaveSchema.safeParse({
      sections: [],
    });
    expect(result.success).toBe(false);
  });

  it('rejects invalid sectionId format', () => {
    const result = bulkSaveSchema.safeParse({
      sections: [
        {
          sectionId: 'not-a-uuid',
          content: 'text',
        },
      ],
    });
    expect(result.success).toBe(false);
  });

  it('rejects missing sections field', () => {
    const result = bulkSaveSchema.safeParse({});
    expect(result.success).toBe(false);
  });
});
