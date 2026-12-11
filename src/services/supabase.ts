// Supabase Client Configuration
// NOTE: Install @supabase/supabase-js terlebih dahulu:
// npx expo install @supabase/supabase-js

// TEMPORARY MOCK - Replace setelah install Supabase
// Uncomment code di bawah setelah install @supabase/supabase-js

/*
import { createClient } from '@supabase/supabase-js';

const supabaseUrl = process.env.EXPO_PUBLIC_SUPABASE_URL || '';
const supabaseAnonKey = process.env.EXPO_PUBLIC_SUPABASE_ANON_KEY || '';

if (!supabaseUrl || !supabaseAnonKey) {
  console.warn(
    '⚠️ Supabase URL or Anon Key tidak ditemukan. ' +
    'Pastikan file .env sudah dibuat dengan EXPO_PUBLIC_SUPABASE_URL dan EXPO_PUBLIC_SUPABASE_ANON_KEY'
  );
}

export const supabase = createClient(supabaseUrl, supabaseAnonKey, {
  auth: {
    storage: undefined,
    autoRefreshToken: true,
    persistSession: true,
    detectSessionInUrl: false,
  },
});
*/

// MOCK Supabase client (temporary untuk development tanpa backend)
export const supabase = {
  auth: {
    getSession: async () => ({ data: { session: null }, error: null }),
    onAuthStateChange: () => ({
      data: { subscription: { unsubscribe: () => {} } },
    }),
    signUp: async () => ({ data: { user: null }, error: new Error('Mock: Supabase not installed') }),
    signInWithPassword: async () => ({ data: { user: null }, error: new Error('Mock: Supabase not installed') }),
    signOut: async () => ({ error: null }),
  },
  from: () => ({
    select: () => ({
      eq: () => ({
        single: async () => ({ data: null, error: new Error('Mock: Supabase not installed') }),
      }),
    }),
    insert: async () => ({ error: new Error('Mock: Supabase not installed') }),
    update: () => ({
      eq: async () => ({ error: new Error('Mock: Supabase not installed') }),
    }),
  }),
} as any;

// Database Types (akan di-update setelah database dibuat)
export interface Profile {
  id: string;
  email: string;
  role: 'user' | 'admin';
  privacy_consent_at: string | null;
  created_at: string;
  updated_at: string;
}

export interface MoodEntry {
  id: string;
  user_id: string;
  entry_date: string; // YYYY-MM-DD
  mood: 'tenang' | 'stabil' | 'cemas';
  created_at: string;
}

export interface Journal {
  id: string;
  user_id: string;
  title: string;
  body: string;
  mood: 'tenang' | 'stabil' | 'cemas' | null;
  created_at: string;
  updated_at: string;
}

export interface EmergencyContact {
  id: string;
  user_id: string;
  name: string;
  phone: string;
  created_at: string;
}

export interface Facility {
  id: string;
  name: string;
  type: 'psikolog' | 'psikiater' | 'rs_jiwa' | 'rs_umum' | 'puskesmas' | 'klinik';
  tier: 1 | 2 | 3;
  address: string | null;
  lat: number;
  lng: number;
  source_url: string | null;
  verified_at: string | null;
  osm_ref: string | null;
  created_at: string;
}
