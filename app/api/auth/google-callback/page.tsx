"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";

import { createBrowserSupabase } from "@/lib/supabase/browser";

/**
 * After Supabase redirects back here with a Google session in the URL,
 * this page: reads that session, sends its access token to our own API
 * route (which creates/links the custom `users` row and sets our real
 * httpOnly session cookie), then sends the student on to /chat.
 *
 * Without this bridge, the student would be "signed in" only according to
 * Supabase's client-side session — not our server-side session cookie that
 * middleware.ts and /chat actually check.
 */
export default function GoogleCallbackPage() {
  const router = useRouter();
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const supabase = createBrowserSupabase();

    async function finish() {
      // detectSessionInUrl (set in lib/supabase/browser.ts) parses the
      // tokens Supabase put in the URL hash and sets the session for us.
      const { data, error: sessionError } = await supabase.auth.getSession();
      const accessToken = data.session?.access_token;

      if (sessionError || !accessToken) {
        setError("Could not complete Google sign-in. Please try again.");
        return;
      }

      try {
        const res = await fetch("/api/auth/google-session", {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${accessToken}`,
          },
        });

        if (!res.ok) {
          const d = await res.json().catch(() => null);
          throw new Error(d?.error ?? "Could not finish signing you in.");
        }

        router.replace("/chat");
        router.refresh();
      } catch (e) {
        setError(e instanceof Error ? e.message : "Something went wrong.");
      }
    }

    finish();
  }, [router]);

  return (
    <div className="flex min-h-screen items-center justify-center bg-slate-50 px-4">
      <div className="text-center">
        {error ? (
          <>
            <p className="mb-4 text-sm text-red-600">{error}</p>
            <a href="/login" className="text-sm font-semibold text-blue-700 hover:underline">
              Back to login
            </a>
          </>
        ) : (
          <p className="text-sm text-slate-500">Finishing sign-in…</p>
        )}
      </div>
    </div>
  );
}
