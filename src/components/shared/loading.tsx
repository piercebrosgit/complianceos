'use client';

import { Loader2 } from 'lucide-react';

interface LoadingProps {
  message?: string;
  size?: 'sm' | 'md' | 'lg';
}

export function Loading({ message = 'Loading...', size = 'md' }: LoadingProps) {
  const iconSize = { sm: 'h-4 w-4', md: 'h-6 w-6', lg: 'h-8 w-8' }[size];
  const textSize = { sm: 'text-sm', md: 'text-base', lg: 'text-lg' }[size];

  return (
    <div className="flex flex-col items-center justify-center gap-3 p-8">
      <Loader2 className={`${iconSize} animate-spin text-muted-foreground`} />
      <p className={`${textSize} text-muted-foreground`}>{message}</p>
    </div>
  );
}

export function PageLoading({ message }: { message?: string }) {
  return (
    <div className="flex min-h-[400px] items-center justify-center">
      <Loading message={message} size="lg" />
    </div>
  );
}

export function InlineLoading() {
  return <Loader2 className="h-4 w-4 animate-spin" />;
}
