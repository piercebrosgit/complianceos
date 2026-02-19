// @vitest-environment happy-dom
import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { ExportDialog } from '@/components/export/export-dialog';

vi.mock('@/lib/utils/logger', () => ({
  logger: { info: vi.fn(), error: vi.fn(), warn: vi.fn(), debug: vi.fn() },
}));

const mockEditor = {
  getHTML: vi.fn(() => '<p>Hello</p>'),
  getText: vi.fn(() => 'Hello'),
  storage: { markdown: { getMarkdown: vi.fn(() => '# Hello') } },
};

// Stub blob download helpers
const createObjectURLSpy = vi.fn(() => 'blob:test');
const revokeObjectURLSpy = vi.fn();

beforeEach(() => {
  vi.clearAllMocks();
  global.URL.createObjectURL = createObjectURLSpy;
  global.URL.revokeObjectURL = revokeObjectURLSpy;
});

const defaultProps = {
  documentId: 'doc-1',
  documentTitle: 'My Document',
  editor: mockEditor as any,
};

describe('ExportDialog', () => {
  it('renders the export trigger button', () => {
    render(<ExportDialog {...defaultProps} />);
    expect(screen.getByRole('button', { name: /export/i })).toBeInTheDocument();
  });

  it('opens dialog when the trigger button is clicked', async () => {
    const user = userEvent.setup();
    render(<ExportDialog {...defaultProps} />);

    await user.click(screen.getByRole('button', { name: /export/i }));

    expect(screen.getByText('Export Document')).toBeInTheDocument();
    expect(
      screen.getByText(/choose a format to export/i)
    ).toBeInTheDocument();
  });

  it('shows all 4 format options', async () => {
    const user = userEvent.setup();
    render(<ExportDialog {...defaultProps} />);

    await user.click(screen.getByRole('button', { name: /export/i }));

    expect(screen.getByText('Markdown')).toBeInTheDocument();
    expect(screen.getByText('HTML')).toBeInTheDocument();
    expect(screen.getByText('Plain Text')).toBeInTheDocument();
    expect(screen.getByText('Word Document')).toBeInTheDocument();
  });

  it('shows the defaultFormat option first when provided', async () => {
    const user = userEvent.setup();
    render(<ExportDialog {...defaultProps} defaultFormat="docx" />);

    await user.click(screen.getByRole('button', { name: /export/i }));

    // The format buttons are rendered in order; the first one should be Word Document
    const buttons = screen.getAllByRole('button').filter((btn) =>
      ['Markdown', 'HTML', 'Plain Text', 'Word Document'].some((label) =>
        btn.textContent?.includes(label)
      )
    );
    expect(buttons[0].textContent).toContain('Word Document');
  });

  it('shows error when editor is null and a non-docx format is selected', async () => {
    const user = userEvent.setup();
    render(<ExportDialog {...defaultProps} editor={null} />);

    await user.click(screen.getByRole('button', { name: /export/i }));
    await user.click(screen.getByText('Markdown'));

    expect(screen.getByText('Editor not ready')).toBeInTheDocument();
  });

  it('disables all format buttons during export', async () => {
    // Make fetch hang so the exporting state persists
    global.fetch = vi.fn(
      () => new Promise(() => {})
    ) as unknown as typeof fetch;

    const user = userEvent.setup();
    render(<ExportDialog {...defaultProps} />);

    await user.click(screen.getByRole('button', { name: /export/i }));

    // Click the docx button to trigger a long-running export
    await user.click(screen.getByText('Word Document'));

    // All format buttons inside the dialog should now be disabled
    const formatButtons = screen
      .getAllByRole('button')
      .filter((btn) =>
        ['Markdown', 'HTML', 'Plain Text', 'Word Document'].some((label) =>
          btn.textContent?.includes(label)
        )
      );

    for (const btn of formatButtons) {
      expect(btn).toBeDisabled();
    }
  });

  it('exports markdown successfully by creating a blob and calling createObjectURL', async () => {
    const user = userEvent.setup();
    render(<ExportDialog {...defaultProps} />);

    await user.click(screen.getByRole('button', { name: /export/i }));
    await user.click(screen.getByText('Markdown'));

    expect(mockEditor.storage.markdown.getMarkdown).toHaveBeenCalled();
    expect(createObjectURLSpy).toHaveBeenCalled();
    expect(revokeObjectURLSpy).toHaveBeenCalled();
  });

  it('exports docx via fetch API', async () => {
    const mockBlob = new Blob(['docx-content'], {
      type: 'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
    });
    global.fetch = vi.fn().mockResolvedValue({
      ok: true,
      blob: () => Promise.resolve(mockBlob),
    }) as unknown as typeof fetch;

    const user = userEvent.setup();
    render(<ExportDialog {...defaultProps} />);

    await user.click(screen.getByRole('button', { name: /export/i }));
    await user.click(screen.getByText('Word Document'));

    await waitFor(() => {
      expect(global.fetch).toHaveBeenCalledWith('/api/v1/export', {
        method: 'POST',
        credentials: 'same-origin',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ document_id: 'doc-1', format: 'docx' }),
      });
    });

    await waitFor(() => {
      expect(createObjectURLSpy).toHaveBeenCalled();
    });
  });
});
