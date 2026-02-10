export interface EditorConfig {
  extensions: unknown[];
  editable: boolean;
  content: string;
}

export interface SlashCommandItem {
  title: string;
  description: string;
  icon: string;
  command: (props: { editor: unknown; range: unknown }) => void;
}

export interface InlineAIAction {
  type: 'rewrite' | 'expand' | 'shorten' | 'fix_grammar' | 'change_tone' | 'custom';
  instruction?: string;
}

export interface AIEditResult {
  original: string;
  suggested: string;
  instruction: string;
}

export interface SideBySideView {
  sectionId: string;
  leftVersionId: string;
  rightVersionId: string;
}

export interface EditorSelection {
  from: number;
  to: number;
  text: string;
}

export interface SectionNode {
  id: string;
  title: string;
  depth: number;
  status: 'planned' | 'queued' | 'running' | 'drafted' | 'validated' | 'failed';
  content: string;
  versionId: string | null;
}

export interface ToolbarAction {
  id: string;
  label: string;
  icon: string;
  action: () => void;
  isActive?: boolean;
  disabled?: boolean;
}
