'use client';

import { DockviewDefaultTab, type IDockviewPanelHeaderProps } from 'dockview-react';

export function NoCloseTab(props: IDockviewPanelHeaderProps) {
  return <DockviewDefaultTab {...props} hideClose />;
}
