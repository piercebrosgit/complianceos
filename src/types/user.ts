import type { MemberRole } from '@/types/database';

// App-level admin scopes
export type AppAdminScope = 'all' | 'users' | 'orgs' | 'billing';

// App admin row from app_admins table
export interface AppAdmin {
  id: string;
  user_id: string;
  scopes: AppAdminScope[];
  granted_by: string | null;
  created_at: string;
}

// Full user profile with joined data
export interface UserProfile {
  id: string;
  display_name: string;
  avatar_url: string | null;
  email: string | null;
  job_title: string | null;
  phone_number: string | null;
  location: string | null;
  bio: string | null;
  department_id: string | null;
  department_name: string | null;
  role: string;
  org_id: string | null;
  org_role: MemberRole;
  is_app_admin: boolean;
  created_at: string;
  updated_at: string;
}

// Org member joined with profile fields
export interface OrgMemberWithProfile {
  id: string;
  org_id: string;
  user_id: string;
  role: MemberRole;
  created_at: string;
  // Joined profile fields
  display_name: string;
  avatar_url: string | null;
  email: string | null;
  job_title: string | null;
  department_name: string | null;
}

// Pending invitation with inviter name
export interface PendingInvitation {
  id: string;
  org_id: string;
  email: string;
  role: string;
  token: string;
  invited_by: string;
  inviter_display_name: string | null;
  expires_at: string;
  created_at: string;
}

// Organization settings
export interface OrgSettings {
  id: string;
  name: string;
  slug: string;
  tier: 'free' | 'pro' | 'enterprise';
  daily_token_limit: number;
  settings: Record<string, unknown>;
  industry: string | null;
  country: string | null;
  employee_count: string | null;
  created_at: string;
  updated_at: string;
}
