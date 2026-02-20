'use client';

import { useEffect, useCallback } from 'react';
import { useDocumentStore } from '@/lib/stores/document-store';
import { api } from '@/lib/utils/api-client';
import type { Document, DocumentSection, DocumentFact, DocumentStateObject } from '@/types/database';
import type { EditorSlotId } from '@/lib/stores/editor-store';

interface DocumentWithRelations {
  document: Document;
  sections: DocumentSection[];
  facts: DocumentFact[];
  dso: DocumentStateObject | null;
}

export function useDocument(documentId: string | null, slot: EditorSlotId = 'primary') {
  const isPrimary = slot === 'primary';

  const currentDocument = useDocumentStore((s) => isPrimary ? s.currentDocument : s.secondaryDocument);
  const sections = useDocumentStore((s) => isPrimary ? s.sections : s.secondarySections);
  const facts = useDocumentStore((s) => isPrimary ? s.facts : s.secondaryFacts);
  const dso = useDocumentStore((s) => isPrimary ? s.dso : s.secondaryDso);
  const isLoading = useDocumentStore((s) => isPrimary ? s.isLoading : s.secondaryLoading);
  const error = useDocumentStore((s) => isPrimary ? s.error : s.secondaryError);

  const setDocument = useDocumentStore((s) => isPrimary ? s.setDocument : s.setSecondaryDocument);
  const setSections = useDocumentStore((s) => isPrimary ? s.setSections : s.setSecondarySections);
  const setFacts = useDocumentStore((s) => isPrimary ? s.setFacts : s.setSecondaryFacts);
  const setDSO = useDocumentStore((s) => isPrimary ? s.setDSO : s.setSecondaryDso);
  const setLoading = useDocumentStore((s) => isPrimary ? s.setLoading : s.setSecondaryLoading);
  const setError = useDocumentStore((s) => isPrimary ? s.setError : s.setSecondaryError);

  const fetchDocument = useCallback(async () => {
    if (!documentId) return;
    setLoading(true);
    setError(null);

    const { data, error: apiError } = await api.get<DocumentWithRelations>(
      `/documents/${documentId}`
    );

    if (apiError) {
      setError(apiError);
    } else if (data) {
      setDocument(data.document);
      setSections(data.sections);
      setFacts(data.facts);
      if (data.dso) setDSO(data.dso);
    }
    setLoading(false);
  }, [documentId, setDocument, setSections, setFacts, setDSO, setLoading, setError]);

  useEffect(() => {
    if (!documentId) return;
    const controller = new AbortController();

    const run = async () => {
      setLoading(true);
      setError(null);

      const { data, error: apiError } = await api.get<DocumentWithRelations>(
        `/documents/${documentId}`,
        { signal: controller.signal }
      );

      if (controller.signal.aborted) return;

      if (apiError) {
        setError(apiError);
      } else if (data) {
        setDocument(data.document);
        setSections(data.sections);
        setFacts(data.facts);
        if (data.dso) setDSO(data.dso);
      }
      setLoading(false);
    };

    run();
    return () => { controller.abort(); };
  }, [documentId, setDocument, setSections, setFacts, setDSO, setLoading, setError]);

  const updateDocument = useCallback(
    async (updates: Partial<Pick<Document, 'title' | 'description' | 'global_prompt' | 'status'>>) => {
      if (!documentId) return;
      const { data, error: apiError } = await api.patch<Document>(
        `/documents/${documentId}`,
        updates
      );
      if (apiError) {
        setError(apiError);
      } else if (data) {
        setDocument(data);
      }
    },
    [documentId, setDocument, setError]
  );

  const addFact = useCallback(
    async (fact: { key: string; value: string; data_type: string }) => {
      if (!documentId) return;
      const { data, error: apiError } = await api.post<DocumentFact>(
        `/documents/${documentId}/facts`,
        fact
      );
      if (apiError) {
        setError(apiError);
      } else if (data) {
        const store = useDocumentStore.getState();
        const currentFacts = isPrimary ? store.facts : store.secondaryFacts;
        setFacts([...currentFacts, data]);
      }
    },
    [documentId, isPrimary, setFacts, setError]
  );

  const updateSection = useCallback(
    async (sectionId: string, updates: Record<string, unknown>) => {
      if (!documentId) return;
      const { data, error: apiError } = await api.patch<DocumentSection>(
        `/documents/${documentId}/sections/${sectionId}`,
        updates
      );
      if (apiError) {
        setError(apiError);
      } else if (data) {
        const store = useDocumentStore.getState();
        const currentSections = isPrimary ? store.sections : store.secondarySections;
        setSections(currentSections.map((s) => (s.id === sectionId ? data : s)));
      }
    },
    [documentId, isPrimary, setSections, setError]
  );

  return {
    document: currentDocument,
    sections,
    facts,
    dso,
    loading: isLoading,
    error,
    refresh: fetchDocument,
    updateDocument,
    addFact,
    updateSection,
  };
}
