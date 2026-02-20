'use client';

import { createContext, useContext, useRef } from 'react';

interface EditorScrollContextValue {
  primaryRef: React.RefObject<HTMLDivElement | null>;
  secondaryRef: React.RefObject<HTMLDivElement | null>;
  primaryDiffRef: React.RefObject<HTMLDivElement | null>;
  secondaryDiffRef: React.RefObject<HTMLDivElement | null>;
}

const EditorScrollContext = createContext<EditorScrollContextValue | null>(null);

export function EditorScrollProvider({ children }: { children: React.ReactNode }) {
  const primaryRef = useRef<HTMLDivElement | null>(null);
  const secondaryRef = useRef<HTMLDivElement | null>(null);
  const primaryDiffRef = useRef<HTMLDivElement | null>(null);
  const secondaryDiffRef = useRef<HTMLDivElement | null>(null);

  return (
    <EditorScrollContext.Provider value={{ primaryRef, secondaryRef, primaryDiffRef, secondaryDiffRef }}>
      {children}
    </EditorScrollContext.Provider>
  );
}

export function useEditorScrollContext() {
  return useContext(EditorScrollContext);
}
