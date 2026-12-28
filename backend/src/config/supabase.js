import { createClient } from '@supabase/supabase-js';
import { env } from './env.js';

const clientOptions = {
  auth: {
    persistSession: false,
    autoRefreshToken: false,
    detectSessionInUrl: false,
  },
};

/**
 * Client publik (publishable/anon key) untuk verifikasi token JWT,
 * login, register, dan operasi yang menghormati RLS.
 */
export const supabasePublic = createClient(
  env.SUPABASE_URL,
  env.SUPABASE_ANON_KEY,
  clientOptions
);

/**
 * Client khusus backend (service role / secret key) yang melewati RLS.
 * HANYA boleh dipanggil di layer service setelah middleware autentikasi & RBAC memvalidasi akses!
 */
export const supabaseAdmin = createClient(
  env.SUPABASE_URL,
  env.SUPABASE_SERVICE_ROLE_KEY,
  clientOptions
);

/**
 * Membuat client dengan konteks token user tertentu bila suatu operasi
 * ingin tetap dievaluasi oleh RLS Supabase.
 */
export function createUserSupabaseClient(accessToken) {
  return createClient(env.SUPABASE_URL, env.SUPABASE_ANON_KEY, {
    ...clientOptions,
    global: {
      headers: {
        Authorization: `Bearer ${accessToken}`,
      },
    },
  });
}
