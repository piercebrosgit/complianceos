-- 00010_user_org_management.sql
-- Extends profiles, adds app_admins, write RLS for org management

-- 1. Extend profiles table with additional fields
ALTER TABLE profiles
  ADD COLUMN IF NOT EXISTS email TEXT,
  ADD COLUMN IF NOT EXISTS job_title TEXT,
  ADD COLUMN IF NOT EXISTS phone_number TEXT,
  ADD COLUMN IF NOT EXISTS location TEXT,
  ADD COLUMN IF NOT EXISTS bio TEXT;

-- 2. Backfill email from auth.users
UPDATE profiles p
SET email = u.email
FROM auth.users u
WHERE p.id = u.id
  AND p.email IS NULL;

-- 3. Index on profiles(email)
CREATE INDEX IF NOT EXISTS idx_profiles_email ON profiles(email);

-- 4. Create app_admins table
CREATE TABLE IF NOT EXISTS app_admins (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL UNIQUE REFERENCES profiles(id) ON DELETE CASCADE,
  scopes TEXT[] DEFAULT '{all}',
  granted_by UUID REFERENCES profiles(id) ON DELETE SET NULL,
  created_at TIMESTAMPTZ DEFAULT now()
);

ALTER TABLE app_admins ENABLE ROW LEVEL SECURITY;

-- 5. is_app_admin() helper function
CREATE OR REPLACE FUNCTION is_app_admin()
RETURNS BOOLEAN
LANGUAGE SQL
SECURITY DEFINER
STABLE
AS $$
  SELECT EXISTS (
    SELECT 1 FROM app_admins WHERE user_id = auth.uid()
  );
$$;

-- 6. RLS for app_admins: only app admins can read/write
CREATE POLICY "app_admins_read"
  ON app_admins FOR SELECT
  USING (is_app_admin());

CREATE POLICY "app_admins_write"
  ON app_admins FOR ALL
  USING (is_app_admin());

-- 7. Write RLS policies for org_members (owner/admin only)
-- Helper: check if current user is owner or admin of a given org
CREATE OR REPLACE FUNCTION is_org_admin(target_org_id UUID)
RETURNS BOOLEAN
LANGUAGE SQL
SECURITY DEFINER
STABLE
AS $$
  SELECT EXISTS (
    SELECT 1 FROM org_members
    WHERE user_id = auth.uid()
      AND org_id = target_org_id
      AND role IN ('owner', 'admin')
  );
$$;

CREATE POLICY "org_members_insert_admin"
  ON org_members FOR INSERT
  WITH CHECK (is_org_admin(org_id));

CREATE POLICY "org_members_update_admin"
  ON org_members FOR UPDATE
  USING (is_org_admin(org_id));

CREATE POLICY "org_members_delete_admin"
  ON org_members FOR DELETE
  USING (is_org_admin(org_id));

-- 8. Write RLS policies for invitations (owner/admin only)
CREATE POLICY "invitations_insert_admin"
  ON invitations FOR INSERT
  WITH CHECK (is_org_admin(org_id));

CREATE POLICY "invitations_update_admin"
  ON invitations FOR UPDATE
  USING (is_org_admin(org_id));

CREATE POLICY "invitations_delete_admin"
  ON invitations FOR DELETE
  USING (is_org_admin(org_id));

-- 9. Write RLS policy for organizations (owner/admin only)
CREATE POLICY "organizations_update_admin"
  ON organizations FOR UPDATE
  USING (is_org_admin(id));

-- 10. Update handle_new_user() trigger to populate profiles.email
CREATE OR REPLACE FUNCTION handle_new_user()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
DECLARE
  org_id UUID;
  slug_val TEXT;
BEGIN
  -- Create profile with email
  INSERT INTO profiles (id, display_name, email, role)
  VALUES (
    NEW.id,
    COALESCE(NEW.raw_user_meta_data->>'display_name', split_part(NEW.email, '@', 1)),
    NEW.email,
    'user'
  );

  -- Create personal org
  slug_val := LOWER(REPLACE(COALESCE(NEW.raw_user_meta_data->>'display_name', split_part(NEW.email, '@', 1)), ' ', '-'))
              || '-' || substr(gen_random_uuid()::text, 1, 8);
  INSERT INTO organizations (id, name, slug)
  VALUES (gen_random_uuid(), COALESCE(NEW.raw_user_meta_data->>'display_name', split_part(NEW.email, '@', 1)) || '''s Org', slug_val)
  RETURNING id INTO org_id;

  -- Add as owner
  INSERT INTO org_members (org_id, user_id, role)
  VALUES (org_id, NEW.id, 'owner');

  -- Create default settings
  INSERT INTO user_settings (user_id, org_id)
  VALUES (NEW.id, org_id);

  RETURN NEW;
END;
$$;
