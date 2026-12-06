export interface SupabaseEnvConfig {
  url: string;
  publishableKey: string;
}

const rawSupabaseUrl = (import.meta.env.VITE_SUPABASE_URL || '').trim().replace(/\/+$/, '');
const rawPublishableKey = (import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY || '').trim();

export function getSupabaseEnv(): SupabaseEnvConfig {
  if (!rawSupabaseUrl || !rawPublishableKey) {
    throw new Error(
      'Supabase environment variables (VITE_SUPABASE_URL, VITE_SUPABASE_PUBLISHABLE_KEY) are missing.'
    );
  }
  return {
    url: rawSupabaseUrl,
    publishableKey: rawPublishableKey,
  };
}

/**
 * Checks synchronously whether Supabase Auth has persisted a staff session token
 * in localStorage, letting public storefront loads skip loading GoTrueClient/Realtime
 * until login or an active session is actually present.
 */
export function hasStoredSupabaseSession(): boolean {
  if (typeof window === 'undefined') return false;
  try {
    for (let i = 0; i < window.localStorage.length; i++) {
      const key = window.localStorage.key(i);
      if (!key || !key.startsWith('sb-') || !key.endsWith('-auth-token')) {
        continue;
      }
      const raw = window.localStorage.getItem(key);
      if (!raw) continue;
      const parsed = JSON.parse(raw) as { access_token?: unknown } | null;
      if (parsed && typeof parsed.access_token === 'string' && parsed.access_token.length > 0) {
        return true;
      }
    }
  } catch {
    return false;
  }
  return false;
}
