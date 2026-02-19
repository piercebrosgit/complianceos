// @vitest-environment happy-dom
import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';

// Use vi.hoisted so the mock fn is available during vi.mock hoisting
const { scrollToIssueMock } = vi.hoisted(() => ({
  scrollToIssueMock: vi.fn(),
}));

vi.mock('@/lib/stores/editor-store', () => ({
  useEditorStore: vi.fn((selector: any) => {
    const state = {
      validationSummary: null,
      validationResults: null,
    };
    return selector(state);
  }),
}));

vi.mock('@/lib/utils/editor-sections', () => ({
  scrollToIssue: scrollToIssueMock,
}));

vi.mock('@/lib/utils/validation-helpers', () => ({
  extractDetailItems: vi.fn(() => []),
}));

vi.mock('@/lib/constants/doc-types', () => ({
  getValidationProfile: vi.fn(() => ({ showWordCount: false })),
}));

// Import the component after mocks are declared
import { OutlineSidebar } from '@/components/editor/outline-sidebar';

beforeEach(() => {
  vi.clearAllMocks();
  global.fetch = vi.fn().mockResolvedValue({
    ok: true,
    json: () => Promise.resolve({ data: [] }),
  }) as unknown as typeof fetch;
});

const defaultProps = {
  documentId: 'doc-1',
  sections: [] as Array<{ id: string; title: string; depth?: number }>,
};

describe('OutlineSidebar', () => {
  it('shows empty state when no sections are provided', () => {
    render(<OutlineSidebar {...defaultProps} />);

    expect(screen.getByText('No sections yet')).toBeInTheDocument();
    expect(
      screen.getByText(/generate or import a document/i)
    ).toBeInTheDocument();
  });

  it('renders section titles', () => {
    const sections = [
      { id: 's1', title: 'Introduction' },
      { id: 's2', title: 'Methods' },
      { id: 's3', title: 'Conclusion' },
    ];
    render(<OutlineSidebar {...defaultProps} sections={sections} />);

    expect(screen.getByText('Introduction')).toBeInTheDocument();
    expect(screen.getByText('Methods')).toBeInTheDocument();
    expect(screen.getByText('Conclusion')).toBeInTheDocument();
  });

  it('indents sections based on depth', () => {
    const sections = [
      { id: 's1', title: 'Chapter 1', depth: 1 },
      { id: 's2', title: 'Section 1.1', depth: 2 },
      { id: 's3', title: 'Subsection 1.1.1', depth: 3 },
    ];
    render(<OutlineSidebar {...defaultProps} sections={sections} />);

    // depth=1 -> indent=0 -> paddingLeft = 6px
    // depth=2 -> indent=16 -> paddingLeft = 22px
    // depth=3 -> indent=32 -> paddingLeft = 38px
    const chapter = screen.getByText('Chapter 1').closest('div[style]');
    const section = screen.getByText('Section 1.1').closest('div[style]');
    const subsection = screen.getByText('Subsection 1.1.1').closest('div[style]');

    expect(chapter?.getAttribute('style')).toContain('padding-left: 6px');
    expect(section?.getAttribute('style')).toContain('padding-left: 22px');
    expect(subsection?.getAttribute('style')).toContain('padding-left: 38px');
  });

  it('shows collapse toggle for parent sections with children', () => {
    const sections = [
      { id: 's1', title: 'Parent', depth: 1 },
      { id: 's2', title: 'Child A', depth: 2 },
      { id: 's3', title: 'Child B', depth: 2 },
      { id: 's4', title: 'Standalone', depth: 1 },
    ];
    render(<OutlineSidebar {...defaultProps} sections={sections} />);

    // The "Parent" section has children, so it should have a collapse toggle button
    // The parent row has a button for collapse and a button for navigation
    const parentRow = screen.getByText('Parent').closest('div[style]')!;
    const buttons = parentRow.querySelectorAll('button');
    // First button is collapse toggle, second is the title/navigation button
    expect(buttons.length).toBeGreaterThanOrEqual(2);
  });

  it('collapses children when collapse toggle is clicked', async () => {
    const user = userEvent.setup();
    const sections = [
      { id: 's1', title: 'Parent', depth: 1 },
      { id: 's2', title: 'Child A', depth: 2 },
      { id: 's3', title: 'Child B', depth: 2 },
    ];
    render(<OutlineSidebar {...defaultProps} sections={sections} />);

    // Children should be visible initially
    expect(screen.getByText('Child A')).toBeInTheDocument();
    expect(screen.getByText('Child B')).toBeInTheDocument();

    // Click the collapse toggle for the parent
    const parentRow = screen.getByText('Parent').closest('div[style]')!;
    const collapseButton = parentRow.querySelectorAll('button')[0];
    await user.click(collapseButton);

    // Children should now be hidden (not rendered)
    expect(screen.queryByText('Child A')).not.toBeInTheDocument();
    expect(screen.queryByText('Child B')).not.toBeInTheDocument();
  });

  it('shows section count in the header', () => {
    const sections = [
      { id: 's1', title: 'Section A' },
      { id: 's2', title: 'Section B' },
      { id: 's3', title: 'Section C' },
    ];
    render(<OutlineSidebar {...defaultProps} sections={sections} />);

    // The header shows the section count as a number
    expect(screen.getByText('Outline')).toBeInTheDocument();
    expect(screen.getByText('3')).toBeInTheDocument();
  });

  it('calls scrollToIssue when a section title is clicked', async () => {
    const user = userEvent.setup();
    const sections = [
      { id: 's1', title: 'Introduction' },
      { id: 's2', title: 'Methods' },
    ];
    render(<OutlineSidebar {...defaultProps} sections={sections} />);

    await user.click(screen.getByText('Introduction'));

    expect(scrollToIssueMock).toHaveBeenCalledWith('s1');
  });
});
