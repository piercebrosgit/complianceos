import { describe, it, expect, beforeEach } from 'vitest';
import { useCreationStore } from '@/lib/stores/creation-store';

describe('useCreationStore', () => {
  beforeEach(() => {
    useCreationStore.getState().reset();
  });

  describe('phase navigation', () => {
    it('starts at phase 1', () => {
      expect(useCreationStore.getState().currentPhase).toBe(1);
    });

    it('advances to next phase', () => {
      useCreationStore.getState().nextPhase();
      expect(useCreationStore.getState().currentPhase).toBe(2);
      useCreationStore.getState().nextPhase();
      expect(useCreationStore.getState().currentPhase).toBe(3);
    });

    it('does not exceed phase 3', () => {
      useCreationStore.getState().setPhase(3);
      useCreationStore.getState().nextPhase();
      expect(useCreationStore.getState().currentPhase).toBe(3);
    });

    it('goes to previous phase', () => {
      useCreationStore.getState().setPhase(3);
      useCreationStore.getState().prevPhase();
      expect(useCreationStore.getState().currentPhase).toBe(2);
    });

    it('does not go below phase 1', () => {
      useCreationStore.getState().prevPhase();
      expect(useCreationStore.getState().currentPhase).toBe(1);
    });

    it('sets phase directly', () => {
      useCreationStore.getState().setPhase(2);
      expect(useCreationStore.getState().currentPhase).toBe(2);
    });
  });

  describe('phase 1 - doc type and template', () => {
    it('sets document type', () => {
      useCreationStore.getState().setDocType('policy');
      expect(useCreationStore.getState().docType).toBe('policy');
    });

    it('sets template', () => {
      useCreationStore.getState().setTemplate('template-123');
      expect(useCreationStore.getState().templateId).toBe('template-123');
    });

    it('clears doc type', () => {
      useCreationStore.getState().setDocType('compliance');
      useCreationStore.getState().setDocType(null);
      expect(useCreationStore.getState().docType).toBeNull();
    });
  });

  describe('phase 2 - Q&A and context', () => {
    it('sets title', () => {
      useCreationStore.getState().setTitle('My Document');
      expect(useCreationStore.getState().title).toBe('My Document');
    });

    it('sets description', () => {
      useCreationStore.getState().setDescription('A test doc');
      expect(useCreationStore.getState().description).toBe('A test doc');
    });

    it('sets global prompt', () => {
      useCreationStore.getState().setGlobalPrompt('Write formally');
      expect(useCreationStore.getState().globalPrompt).toBe('Write formally');
    });

    it('sets QA answers', () => {
      useCreationStore.getState().setQAAnswer('audience', 'Engineers');
      useCreationStore.getState().setQAAnswer('scope', 'Cloud computing');
      expect(useCreationStore.getState().qaAnswers).toEqual({
        audience: 'Engineers',
        scope: 'Cloud computing',
      });
    });

    it('supports array QA answers', () => {
      useCreationStore.getState().setQAAnswer('topics', ['AI', 'Cloud', 'Security']);
      expect(useCreationStore.getState().qaAnswers.topics).toEqual(['AI', 'Cloud', 'Security']);
    });

    it('adds context source', () => {
      useCreationStore.getState().addContextSource({
        id: 'src-1',
        type: 'file',
        name: 'report.pdf',
        content: '',
        fileSize: 1024,
        status: 'pending',
      });
      expect(useCreationStore.getState().contextSources).toHaveLength(1);
      expect(useCreationStore.getState().contextSources[0].name).toBe('report.pdf');
    });

    it('updates context source', () => {
      useCreationStore.getState().addContextSource({
        id: 'src-1',
        type: 'file',
        name: 'report.pdf',
        content: '',
        status: 'pending',
      });
      useCreationStore.getState().updateContextSource('src-1', { status: 'ready', content: 'parsed text' });
      expect(useCreationStore.getState().contextSources[0].status).toBe('ready');
      expect(useCreationStore.getState().contextSources[0].content).toBe('parsed text');
    });

    it('removes context source', () => {
      useCreationStore.getState().addContextSource({
        id: 'src-1', type: 'file', name: 'file1.pdf', content: '', status: 'ready',
      });
      useCreationStore.getState().addContextSource({
        id: 'src-2', type: 'url', name: 'https://example.com', content: '', status: 'ready',
      });
      useCreationStore.getState().removeContextSource('src-1');
      expect(useCreationStore.getState().contextSources).toHaveLength(1);
      expect(useCreationStore.getState().contextSources[0].id).toBe('src-2');
    });
  });

  describe('phase 3 - facts and outline', () => {
    it('sets facts', () => {
      useCreationStore.getState().setFacts([
        { id: 'f1', key: 'company', value: 'Acme', data_type: 'text', confidence: 1 },
      ]);
      expect(useCreationStore.getState().facts).toHaveLength(1);
    });

    it('adds a fact', () => {
      useCreationStore.getState().addFact({ id: 'f2', key: 'ceo', value: 'Jane Doe', data_type: 'text', confidence: 0.9 });
      expect(useCreationStore.getState().facts).toHaveLength(1);
      expect(useCreationStore.getState().facts[0].key).toBe('ceo');
    });

    it('updates a fact', () => {
      useCreationStore.getState().setFacts([
        { id: 'f3', key: 'company', value: 'Acme', data_type: 'text', confidence: 1 },
      ]);
      useCreationStore.getState().updateFact(0, {
        id: 'f3', key: 'company', value: 'Acme Corp', data_type: 'text', confidence: 1,
      });
      expect(useCreationStore.getState().facts[0].value).toBe('Acme Corp');
    });

    it('removes a fact', () => {
      useCreationStore.getState().setFacts([
        { id: 'f4', key: 'a', value: '1', data_type: 'text', confidence: 1 },
        { id: 'f5', key: 'b', value: '2', data_type: 'text', confidence: 1 },
      ]);
      useCreationStore.getState().removeFact(0);
      expect(useCreationStore.getState().facts).toHaveLength(1);
      expect(useCreationStore.getState().facts[0].key).toBe('b');
    });

    it('sets outline', () => {
      useCreationStore.getState().setOutline([
        { id: 'sec-1', title: 'Intro', depth: 0, order: 0, parentId: null, contract: null },
      ]);
      expect(useCreationStore.getState().outline).toHaveLength(1);
    });

    it('updates outline item', () => {
      useCreationStore.getState().setOutline([
        { id: 'sec-1', title: 'Intro', depth: 0, order: 0, parentId: null, contract: null },
      ]);
      useCreationStore.getState().updateOutlineItem('sec-1', { title: 'Introduction' });
      expect(useCreationStore.getState().outline[0].title).toBe('Introduction');
    });

    it('adds outline item', () => {
      useCreationStore.getState().addOutlineItem({
        id: 'sec-1', title: 'New Section', depth: 0, order: 0, parentId: null, contract: null,
      });
      expect(useCreationStore.getState().outline).toHaveLength(1);
    });

    it('removes outline item', () => {
      useCreationStore.getState().setOutline([
        { id: 'sec-1', title: 'A', depth: 0, order: 0, parentId: null, contract: null },
        { id: 'sec-2', title: 'B', depth: 0, order: 1, parentId: null, contract: null },
      ]);
      useCreationStore.getState().removeOutlineItem('sec-1');
      expect(useCreationStore.getState().outline).toHaveLength(1);
      expect(useCreationStore.getState().outline[0].id).toBe('sec-2');
    });

    it('moves outline item', () => {
      useCreationStore.getState().setOutline([
        { id: 'sec-1', title: 'A', depth: 0, order: 0, parentId: null, contract: null },
        { id: 'sec-2', title: 'B', depth: 0, order: 1, parentId: null, contract: null },
      ]);
      useCreationStore.getState().moveOutlineItem('sec-2', 0, 'sec-1');
      const moved = useCreationStore.getState().outline.find((i) => i.id === 'sec-2');
      expect(moved?.order).toBe(0);
      expect(moved?.parentId).toBe('sec-1');
    });
  });

  describe('reset', () => {
    it('resets all state to initial', () => {
      useCreationStore.getState().setDocType('risk');
      useCreationStore.getState().setTitle('Test');
      useCreationStore.getState().setPhase(3);
      useCreationStore.getState().addFact({ id: 'f6', key: 'k', value: 'v', data_type: 'text', confidence: 1 });

      useCreationStore.getState().reset();

      const state = useCreationStore.getState();
      expect(state.currentPhase).toBe(1);
      expect(state.docType).toBeNull();
      expect(state.title).toBe('');
      expect(state.facts).toHaveLength(0);
      expect(state.outline).toHaveLength(0);
    });
  });
});
