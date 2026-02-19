import { createAdminClient } from '@/lib/supabase/admin';

/**
 * Fetch the user's encrypted Gemini API key from user_settings.
 * Returns undefined if no custom key is stored, so the default env-var key is used.
 */
export async function getUserApiKey(userId: string): Promise<string | undefined> {
  const supabase = createAdminClient();
  const { data: settings } = await supabase
    .from('user_settings')
    .select('gemini_api_key_encrypted')
    .eq('user_id', userId)
    .single();

  return settings?.gemini_api_key_encrypted || undefined;
}
