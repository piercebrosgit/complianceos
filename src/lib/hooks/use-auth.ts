'use client';

import { useEffect } from 'react';
import { useAuthStore } from '@/lib/stores/auth-store';

export function useAuth() {
  const store = useAuthStore();

  useEffect(() => {
    if (!store.user && !store.isLoading) {
      store.fetchCurrentUser();
    }
  }, [store.user, store.isLoading]); // eslint-disable-line react-hooks/exhaustive-deps

  return store;
}
