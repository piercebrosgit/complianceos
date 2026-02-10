'use client';

import { useCallback } from 'react';
import { useEditorStore } from '@/lib/stores/editor-store';
import { api } from '@/lib/utils/api-client';

interface AIEditResult {
  original: string;
  suggested: string;
  action: string;
}

export function useEditorActions(documentId: string) {
  const {
    activeSection,
    setActiveSection,
    showAI,
    hideAI,
    setEditable,
    toggleSideBySide,
  } = useEditorStore();

  const requestAIEdit = useCallback(
    async (
      sectionId: string,
      selectedText: string,
      action: string,
      instruction?: string
    ): Promise<AIEditResult | null> => {
      const { data, error } = await api.post<AIEditResult>(
        `/documents/${documentId}/ai-edit`,
        {
          document_id: documentId,
          section_id: sectionId,
          selected_text: selectedText,
          action,
          instruction,
        }
      );

      if (error) {
        console.error('AI edit failed:', error);
        return null;
      }

      return data;
    },
    [documentId]
  );

  const saveSection = useCallback(
    async (sectionId: string, content: string, contentHtml: string) => {
      const { error } = await api.patch(
        `/documents/${documentId}/sections/${sectionId}`,
        { content, content_html: contentHtml }
      );

      if (error) {
        console.error('Save failed:', error);
        return false;
      }
      return true;
    },
    [documentId]
  );

  return {
    activeSection,
    setActiveSection,
    showAI,
    hideAI,
    setEditable,
    toggleSideBySide,
    requestAIEdit,
    saveSection,
  };
}
