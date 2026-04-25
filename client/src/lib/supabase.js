import { createClient } from '@supabase/supabase-js';

const supabaseUrl = import.meta.env.VITE_SUPABASE_URL;
const supabaseAnonKey = import.meta.env.VITE_SUPABASE_ANON_KEY;

export const isSupabaseConfigured =
  Boolean(supabaseUrl) &&
  supabaseUrl !== 'https://your-project-id.supabase.co' &&
  Boolean(supabaseAnonKey) &&
  supabaseAnonKey !== 'your-anon-key-here';

// Only create client when credentials are present and valid
export const supabase = isSupabaseConfigured
  ? createClient(supabaseUrl, supabaseAnonKey, {
      auth: {
        autoRefreshToken: true,
        persistSession: true,
        detectSessionInUrl: false,
        storageKey: 'psm-auth-token',
      },
    })
  : null;

// ── Generic helpers ──────────────────────────────────────────────────────────
export const fromTable = (table) => {
  if (!supabase) throw new Error('Supabase not configured. Check your .env file.');
  return supabase.from(table);
};

export const handleError = (error) => {
  if (error) throw new Error(error.message || 'Database error');
};
