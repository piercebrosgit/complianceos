'use client';

import { useAuth } from '@/lib/hooks/use-auth';
import { ShieldAlert } from 'lucide-react';

export default function SystemAdminLayout({ children }: { children: React.ReactNode }) {
  const { user, isLoading, isAppAdmin } = useAuth();

  if (isLoading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-brand" />
      </div>
    );
  }

  if (!user || !isAppAdmin()) {
    return (
      <div className="flex flex-col items-center justify-center h-64 gap-4">
        <ShieldAlert className="h-12 w-12 text-muted-foreground" />
        <h2 className="text-xl font-semibold">Access Denied</h2>
        <p className="text-muted-foreground text-center max-w-md">
          This area is restricted to platform administrators.
        </p>
      </div>
    );
  }

  return <>{children}</>;
}
