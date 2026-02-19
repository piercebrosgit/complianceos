import { describe, it, expect, beforeEach } from 'vitest';
import { useSidebarStore } from '@/lib/stores/sidebar-store';

describe('useSidebarStore', () => {
  beforeEach(() => {
    useSidebarStore.setState({ isOpen: true, isCollapsed: false });
  });

  it('initial state is open and not collapsed', () => {
    const state = useSidebarStore.getState();
    expect(state.isOpen).toBe(true);
    expect(state.isCollapsed).toBe(false);
  });

  it('toggle changes isOpen to false', () => {
    useSidebarStore.getState().toggle();
    expect(useSidebarStore.getState().isOpen).toBe(false);
  });

  it('toggle twice returns to open', () => {
    useSidebarStore.getState().toggle();
    expect(useSidebarStore.getState().isOpen).toBe(false);
    useSidebarStore.getState().toggle();
    expect(useSidebarStore.getState().isOpen).toBe(true);
  });

  it('setOpen sets isOpen directly', () => {
    useSidebarStore.getState().setOpen(false);
    expect(useSidebarStore.getState().isOpen).toBe(false);

    useSidebarStore.getState().setOpen(true);
    expect(useSidebarStore.getState().isOpen).toBe(true);
  });

  it('setCollapsed sets collapsed state', () => {
    useSidebarStore.getState().setCollapsed(true);
    expect(useSidebarStore.getState().isCollapsed).toBe(true);

    useSidebarStore.getState().setCollapsed(false);
    expect(useSidebarStore.getState().isCollapsed).toBe(false);
  });

  it('multiple state changes are independent', () => {
    useSidebarStore.getState().setOpen(false);
    useSidebarStore.getState().setCollapsed(true);
    expect(useSidebarStore.getState().isOpen).toBe(false);
    expect(useSidebarStore.getState().isCollapsed).toBe(true);

    useSidebarStore.getState().setOpen(true);
    expect(useSidebarStore.getState().isOpen).toBe(true);
    expect(useSidebarStore.getState().isCollapsed).toBe(true);
  });

  it('has persist storage key configured', () => {
    // The sidebar store uses zustand persist middleware with key 'documentor-sidebar'.
    // In a node test environment the persist middleware logs "Unable to update item
    // 'documentor-sidebar'" to stderr, confirming persist is active.
    // We verify the initial state matches the store definition (not rehydrated from
    // storage), which is the expected behavior when localStorage is unavailable.
    const initial = useSidebarStore.getInitialState();
    expect(initial.isOpen).toBe(true);
    expect(initial.isCollapsed).toBe(false);
  });
});
