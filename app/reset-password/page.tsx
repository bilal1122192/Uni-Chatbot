"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";

import { createBrowserSupabase } from "@/lib/supabase/browser";

export default function ResetPasswordPage() {
  const router = useRouter();
  const [ready, setReady] = useState(false);
  const [linkInvalid, setLinkInvalid] = useState(false);
  const [password, setPassword] = useState("");
  const [confirm, setConfirm] = useState("");
  const [status, setStatus] = useState<"idle" | "saving" | "done" | "error">("idle");
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const supabase = createBrowserSupabase();

    // supabase-js reads the recovery token from the URL hash automatically
    // (detectSessionInUrl: true) and fires this event once the session is set.
    const { data: listener } = supabase.auth.onAuthStateChange((event) => {
      if (event === "PASSWORD_RECOVERY") {
        setReady(true);
      }
    });

    // Also check immediately in case the event already fired before we subscribed.
    supabase.auth.getSession().then(({ data }) => {
      if (data.session) setReady(true);
    });

    // If nothing resolves after a few seconds, the link is likely expired/invalid.
    const timeout = setTimeout(() => {
      setReady((r) => r); // no-op read to avoid stale-closure lint warnings
      setLinkInvalid((prev) => prev); // placeholder, real check below
    }, 4000);

    const invalidCheck = setTimeout(() => {
      supabase.auth.getSession().then(({ data }) => {
        if (!data.session) setLinkInvalid(true);
      });
    }, 4000);

    return () => {
      listener.subscription.unsubscribe();
      clearTimeout(timeout);
      clearTimeout(invalidCheck);
    };
  }, []);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);

    if (password.length < 8) {
      setError("Password must be at least 8 characters.");
      return;
    }
    if (password !== confirm) {
      setError("Passwords do not match.");
      return;
    }

    setStatus("saving");
    const supabase = createBrowserSupabase();
    const { data: sessionData } = await supabase.auth.getSession();
    const accessToken = sessionData.session?.access_token;

    if (!accessToken) {
      setError("Your reset link has expired. Please request a new one.");
      setStatus("error");
      return;
    }

    try {
      const res = await fetch("/api/auth/reset-password", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${accessToken}`,
        },
        body: JSON.stringify({ password }),
      });
      if (!res.ok) {
        const data = await res.json().catch(() => null);
        throw new Error(data?.error ?? "Could not reset password.");
      }
      setStatus("done");
      setTimeout(() => router.push("/login"), 2000);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Something went wrong.");
      setStatus("error");
    }
  }

  return (
    <div className="flex min-h-screen items-center justify-center bg-slate-50 px-4">
      <div className="card">
        <h1 className="mb-1 text-lg font-bold">Reset your password</h1>

        {linkInvalid && !ready && (
          <div className="rounded-lg bg-red-50 px-4 py-3 text-sm text-red-700">
            This reset link is invalid or has expired.{" "}
            <a href="/forgot-password" className="underline">
              Request a new one
            </a>
            .
          </div>
        )}

        {!ready && !linkInvalid && (
          <p className="text-sm text-slate-500">Verifying your reset link…</p>
        )}

        {ready && status !== "done" && (
          <form onSubmit={handleSubmit} className="space-y-4">
            <input
              type="password"
              required
              minLength={8}
              placeholder="New password (min. 8 characters)"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              className="input"
            />
            <input
              type="password"
              required
              placeholder="Confirm new password"
              value={confirm}
              onChange={(e) => setConfirm(e.target.value)}
              className="input"
            />
            {error && <p className="text-sm text-red-600">{error}</p>}
            <button type="submit" disabled={status === "saving"} className="btn-primary w-full">
              {status === "saving" ? "Saving…" : "Set new password"}
            </button>
          </form>
        )}

        {status === "done" && (
          <div className="rounded-lg bg-green-50 px-4 py-3 text-sm text-green-800">
            Password updated. Redirecting to login…
          </div>
        )}
      </div>
    </div>
  );
}
