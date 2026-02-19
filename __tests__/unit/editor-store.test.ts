import { describe, it, expect, beforeEach } from 'vitest';
import { useEditorStore } from '@/lib/stores/editor-store';

describe('useEditorStore', () => {
  beforeEach(() => {
    useEditorStore.getState().reset();
  });

  it('initial state defaults', () => {
    const state = useEditorStore.getState();
    expect(state.editor).toBeNull();
    expect(state.documentId).toBeNull();
    expect(state.activeSection).toBeNull();
    expect(state.isEditable).toBe(true);
    expect(state.selectedText).toBe('');
    expect(state.sideBySideMode).toBe(false);
    expect(state.compareVersions).toBeNull();
    expect(state.sourceViewMode).toBe('rich');
    expect(state.validationSummary).toBeNull();
    expect(state.validationResults).toBeNull();
    expect(state.highlightTarget).toBeNull();
  });

  it('setEditor sets editor instance', () => {
    const editor = { commands: {}, isEditable: true } as any;
    useEditorStore.getState().setEditor(editor);
    expect(useEditorStore.getState().editor).toBe(editor);
  });

  it('setDocumentId sets document id', () => {
    useEditorStore.getState().setDocumentId('doc-123');
    expect(useEditorStore.getState().documentId).toBe('doc-123');
  });

  it('setActiveSection sets section id', () => {
    useEditorStore.getState().setActiveSection('sec-456');
    expect(useEditorStore.getState().activeSection).toBe('sec-456');
  });

  it('setEditable toggles editable', () => {
    useEditorStore.getState().setEditable(false);
    expect(useEditorStore.getState().isEditable).toBe(false);

    useEditorStore.getState().setEditable(true);
    expect(useEditorStore.getState().isEditable).toBe(true);
  });

  it('setSelectedText updates text', () => {
    useEditorStore.getState().setSelectedText('Hello world');
    expect(useEditorStore.getState().selectedText).toBe('Hello world');
  });

  it('toggleSideBySide flips sideBySideMode', () => {
    expect(useEditorStore.getState().sideBySideMode).toBe(false);
    useEditorStore.getState().toggleSideBySide();
    expect(useEditorStore.getState().sideBySideMode).toBe(true);
  });

  it('toggleSideBySide toggles back', () => {
    useEditorStore.getState().toggleSideBySide();
    expect(useEditorStore.getState().sideBySideMode).toBe(true);
    useEditorStore.getState().toggleSideBySide();
    expect(useEditorStore.getState().sideBySideMode).toBe(false);
  });

  it('setCompareVersions sets versions', () => {
    const versions = { left: 'v1', right: 'v2' };
    useEditorStore.getState().setCompareVersions(versions);
    expect(useEditorStore.getState().compareVersions).toEqual(versions);
  });

  it('setValidationSummary sets summary', () => {
    const perSection: Record<string, { errors: number; warnings: number }> = {
      'sec-1': { errors: 2, warnings: 1 },
    };
    const summary = { perSection };
    useEditorStore.getState().setValidationSummary(summary);
    expect(useEditorStore.getState().validationSummary).toBe(summary);
    expect(useEditorStore.getState().validationSummary?.perSection['sec-1']).toEqual({
      errors: 2,
      warnings: 1,
    });
  });

  it('setHighlightTarget sets target', () => {
    const target = { sectionId: 'sec-1', searchText: 'important' };
    useEditorStore.getState().setHighlightTarget(target);
    expect(useEditorStore.getState().highlightTarget).toEqual(target);
  });

  it('reset restores initial state', () => {
    useEditorStore.getState().setEditor({ commands: {} } as any);
    useEditorStore.getState().setDocumentId('doc-1');
    useEditorStore.getState().setActiveSection('sec-1');
    useEditorStore.getState().setEditable(false);
    useEditorStore.getState().setSelectedText('selected');
    useEditorStore.getState().toggleSideBySide();
    useEditorStore.getState().setCompareVersions({ left: 'a', right: 'b' });
    useEditorStore.getState().setHighlightTarget({ sectionId: 'sec-1' });

    useEditorStore.getState().reset();

    const state = useEditorStore.getState();
    expect(state.editor).toBeNull();
    expect(state.documentId).toBeNull();
    expect(state.activeSection).toBeNull();
    expect(state.isEditable).toBe(true);
    expect(state.selectedText).toBe('');
    expect(state.sideBySideMode).toBe(false);
    expect(state.compareVersions).toBeNull();
    expect(state.sourceViewMode).toBe('rich');
    expect(state.validationSummary).toBeNull();
    expect(state.validationResults).toBeNull();
    expect(state.highlightTarget).toBeNull();
  });
});
