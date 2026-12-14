import { createClient } from '@supabase/supabase-js';

// Public Supabase project URL and publishable (anon) key.
// Never place service_role/secret keys in frontend code; database access is governed by RLS.
const DEFAULT_SUPABASE_URL = 'https://barhbcbdsqhrvrkbuaon.supabase.co';
const DEFAULT_SUPABASE_ANON_KEY = 'sb_publishable_gDsld09Zw0w1xb8LjgkuVA_MdHmIahW';

const envUrl = import.meta.env.VITE_SUPABASE_URL?.trim() || '';
const envKey = import.meta.env.VITE_SUPABASE_ANON_KEY?.trim() || '';

const supabaseUrl =
  envUrl && !envUrl.includes('your-project-id') ? envUrl : DEFAULT_SUPABASE_URL;
const supabaseAnonKey =
  envKey && !envKey.includes('your-supabase-anon') ? envKey : DEFAULT_SUPABASE_ANON_KEY;

export const isSupabaseConfigured = Boolean(supabaseUrl) && Boolean(supabaseAnonKey);

export const supabase = isSupabaseConfigured
  ? createClient(supabaseUrl, supabaseAnonKey, {
      auth: {
        persistSession: true,
        autoRefreshToken: true,
        detectSessionInUrl: true,
      },
      realtime: {
        params: {
          eventsPerSecond: 10,
        },
      },
    })
  : null;

export function requireSupabase() {
  if (!supabase) {
    throw new Error(
      'Supabase is not configured. Add VITE_SUPABASE_URL and VITE_SUPABASE_ANON_KEY to your .env file.'
    );
  }
  return supabase;
}

export const STORAGE_BUCKETS = {
  AVATARS: 'avatars',
  CHAT_MEDIA: 'chat-media',
  POSTS_MEDIA: 'posts-media',
  STORIES_MEDIA: 'stories-media',
  REELS_MEDIA: 'reels-media',
};
