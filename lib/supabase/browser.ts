"use client";

import { createClient } from "@supabase/supabase-js";

/**
 * Browser-side Supabase client, used ONLY for the password-reset flow
 * (reading the recovery session Supabase puts in the URL after the user
 * clicks the email link). It uses the PUBLISHABLE key, which is safe to
 * expose to the browser — never put the secret key here.
 *
 * Requires these in .env.local (and in next.config/Vercel env):
 *   NEXT_PUBLIC_SUPABASE_URL=...
 *   NEXT_PUBLIC_SUPABASE_ANON_KEY=...   (your sb_publishable_... key)
 */
export function createBrowserSupabase() {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL!;
  const anonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!;
  return createClient(url, anonKey, {
    auth: {
      // Supabase puts the recovery token in the URL hash after redirecting
      // back from the reset email; this makes supabase-js read it automatically.
      detectSessionInUrl: true,
      persistSession: true,
      autoRefreshToken: true,
    },
  });
}
