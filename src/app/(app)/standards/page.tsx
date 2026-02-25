'use client';

import { useEffect } from 'react';
import { useRouter } from 'next/navigation';

export default function StandardsPage() {
  const router = useRouter();

  useEffect(() => {
    router.replace('/regulations?tab=standards');
  }, [router]);

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-3xl font-bold tracking-tight">Standards</h1>
        <p className="text-muted-foreground">Redirecting to Regulations & Standards...</p>
      </div>
    </div>
  );
}
