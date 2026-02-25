import { createServerClient } from '@/lib/supabase/server';
import type { SupabaseClient } from '@supabase/supabase-js';
import type { Database } from '@/lib/supabase/database.types';
import type { MemberRole } from '@/types/database';

type ServerClient = SupabaseClient<Database>;

/**
 * Gets the authenticated user from the current request.
 * Returns the supabase client and user, or null if not authenticated.
 */
export async function getAuthenticatedUser() {
  const supabase = await createServerClient();
  const { data: { user } } = await supabase.auth.getUser();
  return { supabase, user };
}

/**
 * Gets a user's org membership (org_id and role).
 */
export async function getUserMembership(supabase: ServerClient, userId: string) {
  const { data } = await supabase
    .from('org_members' as any)
    .select('org_id, role')
    .eq('user_id', userId)
    .limit(1)
    .single();

  return data as { org_id: string; role: MemberRole } | null;
}

/**
 * Returns true if the role is owner or admin.
 */
export function isOrgAdmin(role: string): boolean {
  return role === 'owner' || role === 'admin';
}

/**
 * Checks whether a user is a global app admin.
 */
export async function isAppAdmin(supabase: ServerClient, userId: string): Promise<boolean> {
  const { data } = await supabase
    .from('app_admins' as any)
    .select('id')
    .eq('user_id', userId)
    .limit(1)
    .single();

  return !!data;
}
