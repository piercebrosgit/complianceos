'use client';

import type { ReactNode } from 'react';

interface WidgetWrapperProps {
  children: ReactNode;
}

export function WidgetWrapper({ children }: WidgetWrapperProps) {
  return (
    <div className="h-full w-full overflow-auto">
      {children}
    </div>
  );
}
