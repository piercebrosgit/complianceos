import { describe, it, expect, beforeEach, vi } from 'vitest';
import { useLayoutRegistryStore } from '@/lib/stores/layout-registry-store';

function makePageConfig(overrides: Record<string, unknown> = {}) {
  return {
    pageId: 'editor',
    presets: [{ id: 'default', label: 'Default' }],
    widgets: [{ id: 'outline', label: 'Outline', icon: {} as any, defaultPosition: { referencePanel: 'main', direction: 'left' } }],
    onSwitchPreset: vi.fn(),
    onToggleWidget: vi.fn(),
    onSavePreset: vi.fn(),
    onLoadPreset: vi.fn(),
    onDeletePreset: vi.fn(),
    getNamedPresets: vi.fn(() => ['custom-1']),
    ...overrides,
  };
}

describe('useLayoutRegistryStore', () => {
  beforeEach(() => {
    useLayoutRegistryStore.setState({
      pageId: null,
      presets: [],
      widgets: [],
      visibleWidgets: new Set<string>(),
      onSwitchPreset: null,
      onToggleWidget: null,
      onSavePreset: null,
      onLoadPreset: null,
      onDeletePreset: null,
      getNamedPresets: null,
    });
  });

  it('initial state has null pageId', () => {
    const state = useLayoutRegistryStore.getState();
    expect(state.pageId).toBeNull();
    expect(state.presets).toEqual([]);
    expect(state.widgets).toEqual([]);
    expect(state.visibleWidgets).toEqual(new Set());
    expect(state.onSwitchPreset).toBeNull();
    expect(state.onToggleWidget).toBeNull();
    expect(state.onSavePreset).toBeNull();
    expect(state.onLoadPreset).toBeNull();
    expect(state.onDeletePreset).toBeNull();
    expect(state.getNamedPresets).toBeNull();
  });

  it('registerPage sets all config fields', () => {
    const config = makePageConfig();
    useLayoutRegistryStore.getState().registerPage(config);

    const state = useLayoutRegistryStore.getState();
    expect(state.pageId).toBe('editor');
    expect(state.presets).toEqual([{ id: 'default', label: 'Default' }]);
    expect(state.widgets).toHaveLength(1);
    expect(state.widgets[0].id).toBe('outline');
  });

  it('registerPage sets callback functions', () => {
    const config = makePageConfig();
    useLayoutRegistryStore.getState().registerPage(config);

    const state = useLayoutRegistryStore.getState();
    expect(state.onSwitchPreset).toBe(config.onSwitchPreset);
    expect(state.onToggleWidget).toBe(config.onToggleWidget);
    expect(state.onSavePreset).toBe(config.onSavePreset);
    expect(state.onLoadPreset).toBe(config.onLoadPreset);
    expect(state.onDeletePreset).toBe(config.onDeletePreset);
    expect(state.getNamedPresets).toBe(config.getNamedPresets);
  });

  it('unregisterPage clears state for matching pageId', () => {
    const config = makePageConfig({ pageId: 'editor' });
    useLayoutRegistryStore.getState().registerPage(config);
    useLayoutRegistryStore.getState().unregisterPage('editor');

    const state = useLayoutRegistryStore.getState();
    expect(state.pageId).toBeNull();
    expect(state.presets).toEqual([]);
    expect(state.widgets).toEqual([]);
    expect(state.visibleWidgets).toEqual(new Set());
    expect(state.onSwitchPreset).toBeNull();
  });

  it('unregisterPage does nothing for non-matching pageId', () => {
    const config = makePageConfig({ pageId: 'editor' });
    useLayoutRegistryStore.getState().registerPage(config);
    useLayoutRegistryStore.getState().unregisterPage('settings');

    const state = useLayoutRegistryStore.getState();
    expect(state.pageId).toBe('editor');
    expect(state.presets).toHaveLength(1);
    expect(state.onSwitchPreset).toBe(config.onSwitchPreset);
  });

  it('setVisibleWidgets updates the set', () => {
    const widgetIds = new Set(['outline', 'facts', 'validation']);
    useLayoutRegistryStore.getState().setVisibleWidgets(widgetIds);
    expect(useLayoutRegistryStore.getState().visibleWidgets).toEqual(widgetIds);
    expect(useLayoutRegistryStore.getState().visibleWidgets.has('outline')).toBe(true);
    expect(useLayoutRegistryStore.getState().visibleWidgets.has('facts')).toBe(true);
  });

  it('registering a new page replaces old one', () => {
    const config1 = makePageConfig({ pageId: 'editor' });
    const config2 = makePageConfig({
      pageId: 'dashboard',
      presets: [{ id: 'compact', label: 'Compact' }],
    });

    useLayoutRegistryStore.getState().registerPage(config1);
    useLayoutRegistryStore.getState().registerPage(config2);

    const state = useLayoutRegistryStore.getState();
    expect(state.pageId).toBe('dashboard');
    expect(state.presets).toEqual([{ id: 'compact', label: 'Compact' }]);
    expect(state.onSwitchPreset).toBe(config2.onSwitchPreset);
  });

  it('callbacks are callable after registration', () => {
    const config = makePageConfig();
    useLayoutRegistryStore.getState().registerPage(config);

    const state = useLayoutRegistryStore.getState();
    state.onSwitchPreset!('default');
    state.onToggleWidget!('outline', true);
    state.onSavePreset!('my-preset');
    state.onLoadPreset!('my-preset');
    state.onDeletePreset!('my-preset');
    const presets = state.getNamedPresets!();

    expect(config.onSwitchPreset).toHaveBeenCalledWith('default');
    expect(config.onToggleWidget).toHaveBeenCalledWith('outline', true);
    expect(config.onSavePreset).toHaveBeenCalledWith('my-preset');
    expect(config.onLoadPreset).toHaveBeenCalledWith('my-preset');
    expect(config.onDeletePreset).toHaveBeenCalledWith('my-preset');
    expect(config.getNamedPresets).toHaveBeenCalled();
    expect(presets).toEqual(['custom-1']);
  });
});
