import { createClient } from '@supabase/supabase-js';
import { getSupabaseEnv } from './supabaseEnv';

const { url, publishableKey } = getSupabaseEnv();

export const supabase = createClient(url, publishableKey, {
  auth: {
    persistSession: true,
    autoRefreshToken: true,
    detectSessionInUrl: false,
  },
});
