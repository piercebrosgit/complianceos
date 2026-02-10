import { describe, it, expect } from 'vitest';
import {
  createDocumentSchema,
  createProjectSchema,
  startJobSchema,
  createFactSchema,
  createSectionSchema,
  updateSectionSchema,
  exportSchema,
  loginSchema,
  signupSchema,
} from '@/lib/schemas';

describe('createDocumentSchema', () => {
  it('validates valid input', () => {
    const result = createDocumentSchema.safeParse({
      title: 'My Document',
      doc_type: 'business_report',
    });
    expect(result.success).toBe(true);
  });

  it('requires title', () => {
    const result = createDocumentSchema.safeParse({
      doc_type: 'business_report',
    });
    expect(result.success).toBe(false);
  });

  it('requires doc_type', () => {
    const result = createDocumentSchema.safeParse({
      title: 'Test',
    });
    expect(result.success).toBe(false);
  });

  it('accepts optional fields', () => {
    const result = createDocumentSchema.safeParse({
      title: 'My Document',
      doc_type: 'prd',
      description: 'A test document',
      global_prompt: 'Write professionally',
      template_id: '123e4567-e89b-12d3-a456-426614174000',
      project_id: '123e4567-e89b-12d3-a456-426614174001',
    });
    expect(result.success).toBe(true);
  });
});

describe('createProjectSchema', () => {
  it('validates valid input', () => {
    const result = createProjectSchema.safeParse({
      name: 'My Project',
    });
    expect(result.success).toBe(true);
  });

  it('requires name', () => {
    const result = createProjectSchema.safeParse({});
    expect(result.success).toBe(false);
  });

  it('accepts optional description', () => {
    const result = createProjectSchema.safeParse({
      name: 'My Project',
      description: 'A test project',
    });
    expect(result.success).toBe(true);
  });
});

describe('startJobSchema', () => {
  it('validates valid input', () => {
    const result = startJobSchema.safeParse({
      document_id: '123e4567-e89b-12d3-a456-426614174000',
      kind: 'generate',
    });
    expect(result.success).toBe(true);
  });

  it('validates all job kinds', () => {
    for (const kind of ['plan', 'generate', 'regenerate', 'review', 'extract_template']) {
      const result = startJobSchema.safeParse({
        document_id: '123e4567-e89b-12d3-a456-426614174000',
        kind,
      });
      expect(result.success).toBe(true);
    }
  });

  it('rejects invalid job kind', () => {
    const result = startJobSchema.safeParse({
      document_id: '123e4567-e89b-12d3-a456-426614174000',
      kind: 'invalid',
    });
    expect(result.success).toBe(false);
  });
});

describe('createFactSchema', () => {
  it('validates valid input', () => {
    const result = createFactSchema.safeParse({
      key: 'company_name',
      value: 'Acme Corp',
      data_type: 'text',
    });
    expect(result.success).toBe(true);
  });

  it('requires key, value, data_type', () => {
    expect(createFactSchema.safeParse({ key: 'k' }).success).toBe(false);
    expect(createFactSchema.safeParse({ value: 'v' }).success).toBe(false);
  });
});

describe('createSectionSchema', () => {
  it('validates valid input', () => {
    const result = createSectionSchema.safeParse({
      title: 'Introduction',
      depth: 0,
      order_index: 0,
    });
    expect(result.success).toBe(true);
  });

  it('requires title', () => {
    const result = createSectionSchema.safeParse({
      depth: 0,
      order_index: 0,
    });
    expect(result.success).toBe(false);
  });

  it('accepts optional contract and skeleton', () => {
    const result = createSectionSchema.safeParse({
      title: 'Market Analysis',
      depth: 1,
      order_index: 2,
      contract: { purpose: 'Analyze the market' },
      skeleton: { headings: ['Overview', 'Trends'] },
    });
    expect(result.success).toBe(true);
  });
});

describe('updateSectionSchema', () => {
  it('allows partial updates', () => {
    const result = updateSectionSchema.safeParse({
      title: 'Updated Title',
    });
    expect(result.success).toBe(true);
  });

  it('allows empty update', () => {
    const result = updateSectionSchema.safeParse({});
    expect(result.success).toBe(true);
  });
});

describe('exportSchema', () => {
  it('validates markdown format', () => {
    const result = exportSchema.safeParse({
      document_id: '123e4567-e89b-12d3-a456-426614174000',
      format: 'markdown',
    });
    expect(result.success).toBe(true);
  });

  it('validates pdf format', () => {
    const result = exportSchema.safeParse({
      document_id: '123e4567-e89b-12d3-a456-426614174000',
      format: 'pdf',
    });
    expect(result.success).toBe(true);
  });

  it('validates docx format', () => {
    const result = exportSchema.safeParse({
      document_id: '123e4567-e89b-12d3-a456-426614174000',
      format: 'docx',
    });
    expect(result.success).toBe(true);
  });

  it('rejects invalid format', () => {
    const result = exportSchema.safeParse({
      document_id: '123e4567-e89b-12d3-a456-426614174000',
      format: 'txt',
    });
    expect(result.success).toBe(false);
  });
});

describe('loginSchema', () => {
  it('validates valid credentials', () => {
    const result = loginSchema.safeParse({
      email: 'user@example.com',
      password: 'securepassword',
    });
    expect(result.success).toBe(true);
  });

  it('rejects invalid email', () => {
    const result = loginSchema.safeParse({
      email: 'not-an-email',
      password: 'password123',
    });
    expect(result.success).toBe(false);
  });

  it('requires password', () => {
    const result = loginSchema.safeParse({
      email: 'user@example.com',
    });
    expect(result.success).toBe(false);
  });
});

describe('signupSchema', () => {
  it('validates valid signup', () => {
    const result = signupSchema.safeParse({
      email: 'user@example.com',
      password: 'securepassword123',
      display_name: 'Test User',
    });
    expect(result.success).toBe(true);
  });

  it('enforces minimum password length', () => {
    const result = signupSchema.safeParse({
      email: 'user@example.com',
      password: 'short',
      display_name: 'Test',
    });
    expect(result.success).toBe(false);
  });
});
