// @vitest-environment happy-dom
import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { ImportDialog } from '@/components/import/import-dialog';

vi.mock('@/components/shared/dropzone', () => ({
  Dropzone: ({ onFiles, accept, disabled }: any) => (
    <div data-testid="dropzone" data-accept={accept} data-disabled={disabled}>
      <button
        onClick={() =>
          onFiles([
            new File(['# Test'], 'test.md', { type: 'text/markdown' }),
          ])
        }
      >
        Upload
      </button>
    </div>
  ),
}));

vi.mock('@/lib/constants/doc-types', () => ({
  DOC_TYPES: [
    { id: 'custom', label: 'Custom', icon: 'Pencil' },
    { id: 'report', label: 'Report', icon: 'BarChart3' },
  ],
}));

vi.mock('@/lib/utils', () => ({
  cn: (...args: any[]) => args.filter(Boolean).join(' '),
}));

vi.mock('@/types/folder', () => ({
  DOCUMENT_CATEGORIES: ['policy', 'contract', 'audit_report', 'questionnaire', 'vendor_assessment', 'general'],
  DOCUMENT_CATEGORY_LABELS: {
    policy: 'Policy', contract: 'Contract', audit_report: 'Audit Report',
    questionnaire: 'Questionnaire', vendor_assessment: 'Vendor Assessment', general: 'General',
  },
  SENSITIVITY_LEVELS: ['public', 'internal', 'confidential', 'restricted'],
  SENSITIVITY_LABELS: {
    public: 'Public', internal: 'Internal', confidential: 'Confidential', restricted: 'Restricted',
  },
}));

beforeEach(() => {
  vi.clearAllMocks();
});

describe('ImportDialog', () => {
  it('renders the import trigger button', () => {
    render(<ImportDialog />);
    expect(screen.getByRole('button', { name: /import/i })).toBeInTheDocument();
  });

  it('opens dialog when the trigger button is clicked', async () => {
    const user = userEvent.setup();
    render(<ImportDialog />);

    await user.click(screen.getByRole('button', { name: /import/i }));

    expect(screen.getByText('Import Document')).toBeInTheDocument();
    expect(
      screen.getByText(/upload a markdown/i)
    ).toBeInTheDocument();  // Matches: "Upload a Markdown (.md), text (.txt), or Word (.docx)..."
  });

  it('shows doc type selector with all type options', async () => {
    const user = userEvent.setup();
    render(<ImportDialog />);

    await user.click(screen.getByRole('button', { name: /import/i }));

    expect(screen.getByText('Custom')).toBeInTheDocument();
    expect(screen.getByText('Report')).toBeInTheDocument();
  });

  it('shows the dropzone for file upload', async () => {
    const user = userEvent.setup();
    render(<ImportDialog />);

    await user.click(screen.getByRole('button', { name: /import/i }));

    expect(screen.getByTestId('dropzone')).toBeInTheDocument();
  });

  it('calls fetch with FormData when a file is uploaded', async () => {
    global.fetch = vi.fn().mockResolvedValue({
      ok: true,
      json: () =>
        Promise.resolve({
          data: { id: 'new-doc-123', sectionCount: 3 },
        }),
    }) as unknown as typeof fetch;

    const user = userEvent.setup();
    render(<ImportDialog />);

    await user.click(screen.getByRole('button', { name: /import/i }));
    await user.click(screen.getByText('Upload'));

    await waitFor(() => {
      expect(global.fetch).toHaveBeenCalledWith(
        '/api/v1/documents/import',
        expect.objectContaining({
          method: 'POST',
          credentials: 'same-origin',
        })
      );
    });

    // Verify the body was FormData
    const fetchCall = (global.fetch as ReturnType<typeof vi.fn>).mock.calls[0];
    expect(fetchCall[1].body).toBeInstanceOf(FormData);
  });

  it('calls onImportSuccess with the new document id on successful import', async () => {
    global.fetch = vi.fn().mockImplementation((url: string) => {
      if (typeof url === 'string' && url.includes('/classify')) {
        return Promise.resolve({
          ok: true,
          json: () =>
            Promise.resolve({
              data: { doc_type: 'custom', categories: ['general'], sub_category: null, sensitivity: 'internal' },
            }),
        });
      }
      return Promise.resolve({
        ok: true,
        json: () =>
          Promise.resolve({
            data: { id: 'new-doc-456', sectionCount: 3 },
          }),
      });
    }) as unknown as typeof fetch;

    const onImportSuccess = vi.fn();
    const user = userEvent.setup();
    render(<ImportDialog onImportSuccess={onImportSuccess} />);

    await user.click(screen.getByRole('button', { name: /import/i }));
    await user.click(screen.getByText('Upload'));

    // After import, Step 2 (classification) appears — click Skip to finish
    await waitFor(() => {
      expect(screen.getByText('Skip')).toBeInTheDocument();
    });
    await user.click(screen.getByText('Skip'));

    await waitFor(() => {
      expect(onImportSuccess).toHaveBeenCalledWith('new-doc-456');
    });
  });

  it('shows error message when import fails', async () => {
    global.fetch = vi.fn().mockResolvedValue({
      ok: false,
      json: () =>
        Promise.resolve({
          error: 'File too large',
        }),
    }) as unknown as typeof fetch;

    const user = userEvent.setup();
    render(<ImportDialog />);

    await user.click(screen.getByRole('button', { name: /import/i }));
    await user.click(screen.getByText('Upload'));

    await waitFor(() => {
      expect(screen.getByText('File too large')).toBeInTheDocument();
    });
  });
});
