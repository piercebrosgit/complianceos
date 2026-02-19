import { describe, it, expect, beforeEach } from 'vitest';
import { useDocumentStore } from '@/lib/stores/document-store';

describe('useDocumentStore', () => {
  beforeEach(() => {
    useDocumentStore.getState().reset();
  });

  it('initial state has null document', () => {
    const state = useDocumentStore.getState();
    expect(state.currentDocument).toBeNull();
    expect(state.sections).toEqual([]);
    expect(state.facts).toEqual([]);
    expect(state.dso).toBeNull();
    expect(state.versions).toEqual([]);
    expect(state.isLoading).toBe(false);
    expect(state.error).toBeNull();
  });

  it('setDocument sets current document', () => {
    const doc = { id: '1', title: 'Test Document' } as any;
    useDocumentStore.getState().setDocument(doc);
    expect(useDocumentStore.getState().currentDocument).toBe(doc);
  });

  it('setDocument to null clears document', () => {
    useDocumentStore.getState().setDocument({ id: '1', title: 'Test' } as any);
    useDocumentStore.getState().setDocument(null);
    expect(useDocumentStore.getState().currentDocument).toBeNull();
  });

  it('setSections replaces all sections', () => {
    const sections = [
      { id: '1', title: 'Section A' } as any,
      { id: '2', title: 'Section B' } as any,
    ];
    useDocumentStore.getState().setSections(sections);
    expect(useDocumentStore.getState().sections).toEqual(sections);
    expect(useDocumentStore.getState().sections).toHaveLength(2);
  });

  it('addSection appends to existing sections', () => {
    useDocumentStore.getState().setSections([{ id: '1', title: 'First' } as any]);
    useDocumentStore.getState().addSection({ id: '2', title: 'Second' } as any);
    expect(useDocumentStore.getState().sections).toHaveLength(2);
    expect(useDocumentStore.getState().sections[1].id).toBe('2');
  });

  it('updateSection updates matching section by id', () => {
    useDocumentStore.getState().setSections([
      { id: '1', title: 'Original', content: 'old' } as any,
    ]);
    useDocumentStore.getState().updateSection('1', { title: 'Updated' });
    expect(useDocumentStore.getState().sections[0].title).toBe('Updated');
    expect((useDocumentStore.getState().sections[0] as any).content).toBe('old');
  });

  it('updateSection leaves non-matching sections unchanged', () => {
    useDocumentStore.getState().setSections([
      { id: '1', title: 'Keep' } as any,
      { id: '2', title: 'Change' } as any,
    ]);
    useDocumentStore.getState().updateSection('2', { title: 'Changed' });
    expect(useDocumentStore.getState().sections[0].title).toBe('Keep');
    expect(useDocumentStore.getState().sections[1].title).toBe('Changed');
  });

  it('removeSection removes by id', () => {
    useDocumentStore.getState().setSections([
      { id: '1', title: 'A' } as any,
      { id: '2', title: 'B' } as any,
      { id: '3', title: 'C' } as any,
    ]);
    useDocumentStore.getState().removeSection('2');
    const sections = useDocumentStore.getState().sections;
    expect(sections).toHaveLength(2);
    expect(sections.map((s) => s.id)).toEqual(['1', '3']);
  });

  it('setFacts replaces all facts', () => {
    const facts = [
      { id: 'f1', key: 'company', value: 'Acme' } as any,
      { id: 'f2', key: 'ceo', value: 'Jane' } as any,
    ];
    useDocumentStore.getState().setFacts(facts);
    expect(useDocumentStore.getState().facts).toEqual(facts);
    expect(useDocumentStore.getState().facts).toHaveLength(2);
  });

  it('addFact appends to existing facts', () => {
    useDocumentStore.getState().setFacts([{ id: 'f1', key: 'a', value: '1' } as any]);
    useDocumentStore.getState().addFact({ id: 'f2', key: 'b', value: '2' } as any);
    expect(useDocumentStore.getState().facts).toHaveLength(2);
    expect(useDocumentStore.getState().facts[1].id).toBe('f2');
  });

  it('updateFact updates matching fact', () => {
    useDocumentStore.getState().setFacts([
      { id: 'f1', key: 'company', value: 'Acme' } as any,
    ]);
    useDocumentStore.getState().updateFact('f1', { value: 'Acme Corp' });
    expect(useDocumentStore.getState().facts[0].value).toBe('Acme Corp');
    expect(useDocumentStore.getState().facts[0].key).toBe('company');
  });

  it('removeFact removes by id', () => {
    useDocumentStore.getState().setFacts([
      { id: 'f1', key: 'a', value: '1' } as any,
      { id: 'f2', key: 'b', value: '2' } as any,
    ]);
    useDocumentStore.getState().removeFact('f1');
    expect(useDocumentStore.getState().facts).toHaveLength(1);
    expect(useDocumentStore.getState().facts[0].id).toBe('f2');
  });

  it('setDSO sets and clears DSO', () => {
    const dso = { id: 'dso-1', state: 'draft' } as any;
    useDocumentStore.getState().setDSO(dso);
    expect(useDocumentStore.getState().dso).toBe(dso);

    useDocumentStore.getState().setDSO(null);
    expect(useDocumentStore.getState().dso).toBeNull();
  });

  it('setLoading toggles loading state', () => {
    useDocumentStore.getState().setLoading(true);
    expect(useDocumentStore.getState().isLoading).toBe(true);

    useDocumentStore.getState().setLoading(false);
    expect(useDocumentStore.getState().isLoading).toBe(false);
  });

  it('reset returns to initial state', () => {
    useDocumentStore.getState().setDocument({ id: '1', title: 'Doc' } as any);
    useDocumentStore.getState().setSections([{ id: 's1', title: 'Sec' } as any]);
    useDocumentStore.getState().setFacts([{ id: 'f1', key: 'k', value: 'v' } as any]);
    useDocumentStore.getState().setDSO({ id: 'dso-1' } as any);
    useDocumentStore.getState().setVersions([{ id: 'v1' } as any]);
    useDocumentStore.getState().setLoading(true);
    useDocumentStore.getState().setError('something went wrong');

    useDocumentStore.getState().reset();

    const state = useDocumentStore.getState();
    expect(state.currentDocument).toBeNull();
    expect(state.sections).toEqual([]);
    expect(state.facts).toEqual([]);
    expect(state.dso).toBeNull();
    expect(state.versions).toEqual([]);
    expect(state.isLoading).toBe(false);
    expect(state.error).toBeNull();
  });
});
