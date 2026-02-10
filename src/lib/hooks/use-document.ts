'use client';

import { useEffect, useCallback } from 'react';
import { useDocumentStore } from '@/lib/stores/document-store';
import { api } from '@/lib/utils/api-client';
import type { Document, DocumentSection, DocumentFact, DocumentStateObject } from '@/types/database';

interface DocumentWithRelations {
  document: Document;
  sections: DocumentSection[];
  facts: DocumentFact[];
  dso: DocumentStateObject | null;
}

export function useDocument(documentId: string | null) {
  const {
    currentDocument,
    sections,
    facts,
    dso,
    isLoading,
    error,
    setDocument,
    setSections,
    setFacts,
    setDSO,
    setLoading,
    setError,
  } = useDocumentStore();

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
    fetchDocument();
  }, [fetchDocument]);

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
        setFacts([...facts, data]);
      }
    },
    [documentId, facts, setFacts, setError]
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
        setSections(sections.map((s) => (s.id === sectionId ? data : s)));
      }
    },
    [documentId, sections, setSections, setError]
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
