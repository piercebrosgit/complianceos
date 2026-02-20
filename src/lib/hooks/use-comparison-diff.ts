'use client';

import { useMemo, useEffect, useState } from 'react';
import { useEditorStore } from '@/lib/stores/editor-store';
import { buildDiffLines, type DiffLine } from '@/lib/utils/diff-utils';

export function useComparisonDiff() {
  const comparisonMode = useEditorStore((s) => s.comparisonMode);
  const primaryEditor = useEditorStore((s) => s.primary.editor);
  const secondaryEditor = useEditorStore((s) => s.secondary.editor);

  // Track content revision to trigger recompute on editor updates
  const [revision, setRevision] = useState(0);

  useEffect(() => {
    if (!comparisonMode || !primaryEditor || !secondaryEditor) return;

    const bump = () => setRevision((r) => r + 1);

    primaryEditor.on('update', bump);
    secondaryEditor.on('update', bump);

    return () => {
      primaryEditor.off('update', bump);
      secondaryEditor.off('update', bump);
    };
  }, [comparisonMode, primaryEditor, secondaryEditor]);

  const diffRows = useMemo(() => {
    if (!comparisonMode || !primaryEditor || !secondaryEditor) return [];
    // revision is read here to trigger recomputation
    void revision;
    return buildDiffLines(primaryEditor.getText(), secondaryEditor.getText());
  }, [comparisonMode, primaryEditor, secondaryEditor, revision]);

  const stats = useMemo(() => {
    let added = 0, removed = 0, modified = 0;
    for (const r of diffRows) {
      if (r.type === 'added') added++;
      else if (r.type === 'removed') removed++;
      else if (r.type === 'modified') modified++;
    }
    return { added, removed, modified };
  }, [diffRows]);

  return { diffRows, stats, comparisonMode };
}
