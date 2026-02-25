'use client';

import { create } from 'zustand';
import type { UserProfile, OrgSettings } from '@/types/user';
import type { MemberRole } from '@/types/database';
import { api } from '@/lib/utils/api-client';

interface AuthStore {
  // State
  user: UserProfile | null;
  org: OrgSettings | null;
  isLoading: boolean;
  error: string | null;

  // Computed helpers (derived from user)
  isOrgAdmin: () => boolean;
  isAppAdmin: () => boolean;
  canManageOrg: () => boolean;

  // Actions
  fetchCurrentUser: () => Promise<void>;
  fetchOrg: () => Promise<void>;
  updateProfile: (updates: Partial<UserProfile>) => Promise<boolean>;
  reset: () => void;
}

const initialState = {
  user: null as UserProfile | null,
  org: null as OrgSettings | null,
  isLoading: false,
  error: null as string | null,
};

export const useAuthStore = create<AuthStore>()((set, get) => ({
  ...initialState,

  isOrgAdmin: () => {
    const role = get().user?.org_role;
    return role === 'owner' || role === 'admin';
  },

  isAppAdmin: () => {
    return get().user?.is_app_admin === true;
  },

  canManageOrg: () => {
    const u = get().user;
    if (!u) return false;
    return u.org_role === 'owner' || u.org_role === 'admin' || u.is_app_admin;
  },

  fetchCurrentUser: async () => {
    set({ isLoading: true, error: null });
    const { data, error } = await api.get<UserProfile>('/users/profile');
    if (error) {
      set({ error, isLoading: false });
    } else {
      set({ user: data, isLoading: false });
    }
  },

  fetchOrg: async () => {
    const { data, error } = await api.get<OrgSettings>('/organizations');
    if (error) {
      set({ error });
    } else {
      set({ org: data });
    }
  },

  updateProfile: async (updates) => {
    const { data, error } = await api.patch<UserProfile>('/users/profile', updates);
    if (error) {
      set({ error });
      return false;
    }
    // Merge updated fields into current user
    const current = get().user;
    if (current && data) {
      set({ user: { ...current, ...data } });
    }
    return true;
  },

  reset: () => set(initialState),
}));
