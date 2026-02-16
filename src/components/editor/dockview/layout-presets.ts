import type { DockviewApi } from 'dockview-react';

interface PresetOptions {
  documentId: string;
  autoRunValidation?: boolean;
}

function clearAndBuild(api: DockviewApi) {
  // Remove all existing panels
  const panels = api.panels;
  for (const panel of [...panels]) {
    panel.api.close();
  }
}

/**
 * Default layout: Toolbar (top) | Outline (left) | Editor (center) | [Validation, AI Assist, Jobs] tabbed (right)
 */
export function applyDefaultPreset(api: DockviewApi, opts: PresetOptions) {
  clearAndBuild(api);

  const toolbar = api.addPanel({
    id: 'toolbar',
    component: 'toolbar',
    title: 'Toolbar',
    params: { documentId: opts.documentId },
  });

  const outline = api.addPanel({
    id: 'outline',
    component: 'outline',
    title: 'Outline',
    params: { documentId: opts.documentId, autoRunValidation: opts.autoRunValidation },
    position: { referencePanel: toolbar, direction: 'below' },
  });

  const editor = api.addPanel({
    id: 'editor',
    component: 'editor',
    title: 'Editor',
    params: { documentId: opts.documentId },
    position: { referencePanel: outline, direction: 'right' },
  });

  const validation = api.addPanel({
    id: 'validation',
    component: 'validation',
    title: 'Validation',
    params: { documentId: opts.documentId, autoRunValidation: opts.autoRunValidation },
    position: { referencePanel: editor, direction: 'right' },
  });

  api.addPanel({
    id: 'aiAssist',
    component: 'aiAssist',
    title: 'AI Assist',
    params: { documentId: opts.documentId },
    position: { referencePanel: validation, direction: 'within' },
  });

  api.addPanel({
    id: 'jobStatus',
    component: 'jobStatus',
    title: 'Jobs',
    params: { documentId: opts.documentId },
    position: { referencePanel: validation, direction: 'within' },
  });

  // Set initial sizes: toolbar row short, outline ~15%, right ~25%
  api.getGroup(toolbar.group!.id)?.api.setSize({ height: 50 });
  api.getGroup(outline.group!.id)?.api.setSize({ width: 220 });
  api.getGroup(validation.group!.id)?.api.setSize({ width: 340 });
}

/**
 * Writing mode: Toolbar (top) | Editor (full width below)
 */
export function applyWritingPreset(api: DockviewApi, opts: PresetOptions) {
  clearAndBuild(api);

  const toolbar = api.addPanel({
    id: 'toolbar',
    component: 'toolbar',
    title: 'Toolbar',
    params: { documentId: opts.documentId },
  });

  api.addPanel({
    id: 'editor',
    component: 'editor',
    title: 'Editor',
    params: { documentId: opts.documentId },
    position: { referencePanel: toolbar, direction: 'below' },
  });

  api.getGroup(toolbar.group!.id)?.api.setSize({ height: 50 });
}

/**
 * Review mode: Toolbar (top) | Outline (left) | Editor (center) | AI Assist (right)
 */
export function applyReviewPreset(api: DockviewApi, opts: PresetOptions) {
  clearAndBuild(api);

  const toolbar = api.addPanel({
    id: 'toolbar',
    component: 'toolbar',
    title: 'Toolbar',
    params: { documentId: opts.documentId },
  });

  const outline = api.addPanel({
    id: 'outline',
    component: 'outline',
    title: 'Outline',
    params: { documentId: opts.documentId },
    position: { referencePanel: toolbar, direction: 'below' },
  });

  const editor = api.addPanel({
    id: 'editor',
    component: 'editor',
    title: 'Editor',
    params: { documentId: opts.documentId },
    position: { referencePanel: outline, direction: 'right' },
  });

  api.addPanel({
    id: 'aiAssist',
    component: 'aiAssist',
    title: 'AI Assist',
    params: { documentId: opts.documentId },
    position: { referencePanel: editor, direction: 'right' },
  });

  api.getGroup(toolbar.group!.id)?.api.setSize({ height: 50 });
  api.getGroup(outline.group!.id)?.api.setSize({ width: 220 });
}

/**
 * Validation mode: Toolbar (top) | Outline (left) | Editor (center) | Validation (right) + Jobs (below right)
 */
export function applyValidationPreset(api: DockviewApi, opts: PresetOptions) {
  clearAndBuild(api);

  const toolbar = api.addPanel({
    id: 'toolbar',
    component: 'toolbar',
    title: 'Toolbar',
    params: { documentId: opts.documentId },
  });

  const outline = api.addPanel({
    id: 'outline',
    component: 'outline',
    title: 'Outline',
    params: { documentId: opts.documentId },
    position: { referencePanel: toolbar, direction: 'below' },
  });

  const editor = api.addPanel({
    id: 'editor',
    component: 'editor',
    title: 'Editor',
    params: { documentId: opts.documentId },
    position: { referencePanel: outline, direction: 'right' },
  });

  const validation = api.addPanel({
    id: 'validation',
    component: 'validation',
    title: 'Validation',
    params: { documentId: opts.documentId, autoRunValidation: true },
    position: { referencePanel: editor, direction: 'right' },
  });

  api.addPanel({
    id: 'jobStatus',
    component: 'jobStatus',
    title: 'Jobs',
    params: { documentId: opts.documentId },
    position: { referencePanel: validation, direction: 'below' },
  });

  api.getGroup(toolbar.group!.id)?.api.setSize({ height: 50 });
  api.getGroup(outline.group!.id)?.api.setSize({ width: 220 });
  api.getGroup(validation.group!.id)?.api.setSize({ width: 340 });
}

export type LayoutPresetId = 'default' | 'writing' | 'review' | 'validation';

export const LAYOUT_PRESETS: Record<LayoutPresetId, { label: string; apply: (api: DockviewApi, opts: PresetOptions) => void }> = {
  default: { label: 'Default Layout', apply: applyDefaultPreset },
  writing: { label: 'Writing Mode', apply: applyWritingPreset },
  review: { label: 'Review Mode', apply: applyReviewPreset },
  validation: { label: 'Validation Mode', apply: applyValidationPreset },
};
