"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";

import { createBrowserSupabase } from "@/lib/supabase/browser";

// Leave empty to allow any email. Example: ["student.uet.edu.pk", "uet.edu.pk"]
const ALLOWED_DOMAINS: string[] = [];

const icon = "h-5 w-5";
const EyeIcon = ({ off }: { off: boolean }) => (
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className={icon}>
    {off ? (
      <>
        <path d="M17.94 17.94A10.9 10.9 0 0 1 12 19C5.5 19 2 12 2 12a18.5 18.5 0 0 1 4.06-5.06M9.9 4.24A10.9 10.9 0 0 1 12 5c6.5 0 10 7 10 7a18.5 18.5 0 0 1-2.16 3.19M14.12 14.12a3 3 0 1 1-4.24-4.24" />
        <line x1="2" y1="2" x2="22" y2="22" />
      </>
    ) : (
      <>
        <path d="M2 12s3.5-7 10-7 10 7 10 7-3.5 7-10 7S2 12 2 12Z" />
        <circle cx="12" cy="12" r="3" />
      </>
    )}
  </svg>
);
const GoogleIcon = () => (
  <svg viewBox="0 0 48 48" className={icon}>
    <path fill="#EA4335" d="M24 9.5c3.5 0 6.6 1.2 9.1 3.6l6.8-6.8C35.8 2.4 30.3 0 24 0 14.6 0 6.5 5.4 2.6 13.2l7.9 6.1C12.4 13.6 17.7 9.5 24 9.5z" />
    <path fill="#4285F4" d="M46.5 24.5c0-1.6-.1-3.1-.4-4.5H24v9h12.7c-.6 3-2.3 5.5-4.8 7.2l7.5 5.8c4.4-4.1 7.1-10.1 7.1-17.5z" />
    <path fill="#FBBC05" d="M10.5 28.7A14.5 14.5 0 0 1 9.5 24c0-1.6.3-3.2.8-4.7l-7.9-6.1A24 24 0 0 0 0 24c0 3.9.9 7.5 2.6 10.8l7.9-6.1z" />
    <path fill="#34A853" d="M24 48c6.5 0 11.9-2.1 15.9-5.8l-7.5-5.8c-2.1 1.4-4.9 2.3-8.4 2.3-6.3 0-11.6-4.1-13.5-9.8l-7.9 6.1C6.5 42.6 14.6 48 24 48z" />
  </svg>
);
const Spinner = () => (
  <svg className="h-5 w-5 animate-spin" viewBox="0 0 24 24" fill="none">
    <circle cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" className="opacity-25" />
    <path d="M4 12a8 8 0 0 1 8-8" stroke="currentColor" strokeWidth="4" strokeLinecap="round" />
  </svg>
);

const inputCls =
  "w-full rounded-xl border border-slate-300 bg-white px-4 py-3 text-slate-900 placeholder:text-slate-400 outline-none transition focus:border-blue-500 focus:ring-4 focus:ring-blue-100";

function strength(p: string) {
  let s = 0;
  if (p.length >= 8) s++;
  if (/[a-z]/.test(p) && /[A-Z]/.test(p)) s++;
  if (/\d/.test(p)) s++;
  if (/[^A-Za-z0-9]/.test(p)) s++;
  return s;
}

type Mode = "login" | "signup" | "reset";

export default function LoginPage() {
  const router = useRouter();
  const [mode, setMode] = useState<Mode>("login");
  const [fullName, setFullName] = useState("");
  const [studentId, setStudentId] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirm, setConfirm] = useState("");
  const [show, setShow] = useState(false);
  const [loading, setLoading] = useState(false);
  const [googleLoading, setGoogleLoading] = useState(false);
  const [err, setErr] = useState("");
  const [msg, setMsg] = useState("");

  const switchMode = (m: Mode) => {
    setMode(m);
    setErr("");
    setMsg("");
    setPassword("");
    setConfirm("");
    setShow(false);
  };

  async function handleGoogleLogin() {
    setErr("");
    setGoogleLoading(true);
    try {
      const supabase = createBrowserSupabase();
      const { error } = await supabase.auth.signInWithOAuth({
        provider: "google",
        options: { redirectTo: `${window.location.origin}/auth/google-callback` },
      });
      if (error) throw error;
      // On success the browser is now being redirected to Google; this
      // page's job is done. (googleLoading intentionally stays true.)
    } catch (ex) {
      setErr(ex instanceof Error ? ex.message : "Could not start Google sign-in.");
      setGoogleLoading(false);
    }
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setErr("");
    setMsg("");
    const em = email.trim().toLowerCase();

    if (mode !== "reset" && ALLOWED_DOMAINS.length && !ALLOWED_DOMAINS.some((d) => em.endsWith("@" + d))) {
      setErr("Please use your university email address.");
      return;
    }

    setLoading(true);
    try {
      if (mode === "login") {
        const res = await fetch("/api/auth/login", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ email: em, password }),
        });
        if (!res.ok) {
          const data = await res.json().catch(() => null);
          throw new Error(data?.error ?? "Invalid email or password.");
        }
        // The httpOnly session cookie is now set by the API route.
        // Navigate + refresh so the server re-reads it before rendering /chat.
        router.replace("/chat");
        router.refresh();
        return; // keep loading=true during navigation
      }

      if (mode === "signup") {
        if (password.length < 8) throw new Error("Password must be at least 8 characters.");
        if (password !== confirm) throw new Error("Passwords do not match.");

        const res = await fetch("/api/auth/register", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            email: em,
            password,
            fullName: fullName.trim(),
            studentId: studentId.trim(),
          }),
        });
        if (!res.ok) {
          const data = await res.json().catch(() => null);
          throw new Error(data?.error ?? "Could not create the account.");
        }
        router.replace("/chat");
        router.refresh();
        return;
      }

      // mode === "reset"
      const res = await fetch("/api/auth/forgot-password", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email: em }),
      });
      if (!res.ok) {
        const data = await res.json().catch(() => null);
        throw new Error(data?.error ?? "Something went wrong. Please try again.");
      }
      setMsg("If this email has an account, a reset link is on its way.");
    } catch (ex) {
      setErr(ex instanceof Error ? ex.message : "Something went wrong. Please try again.");
    } finally {
      setLoading(false);
    }
  }

  const score = strength(password);
  const barColor = ["bg-slate-200", "bg-red-500", "bg-orange-500", "bg-yellow-500", "bg-green-500"][score];
  const needsPassword = mode === "login" || mode === "signup";
  const needsConfirm = mode === "signup";
  const titles: Record<Mode, [string, string]> = {
    login: ["Welcome back", "Log in to ask your department questions."],
    signup: ["Create your account", "Join with your university email."],
    reset: ["Reset password", "We will email you a reset link."],
  };
  const submitLabel = { login: "Log in", signup: "Create account", reset: "Send reset link" }[mode];

  function PasswordField({
    label,
    value,
    onChange,
    auto,
  }: {
    label: string;
    value: string;
    onChange: (v: string) => void;
    auto: string;
  }) {
    return (
      <div>
        <label className="mb-1.5 block text-sm font-semibold text-slate-700">{label}</label>
        <div className="relative">
          <input
            type={show ? "text" : "password"}
            value={value}
            onChange={(e) => onChange(e.target.value)}
            required
            autoComplete={auto}
            placeholder="••••••••"
            className={inputCls + " pr-12"}
          />
          <button
            type="button"
            onClick={() => setShow(!show)}
            aria-label={show ? "Hide password" : "Show password"}
            className="absolute inset-y-0 right-0 flex items-center px-4 text-slate-500 hover:text-slate-800"
          >
            <EyeIcon off={show} />
          </button>
        </div>
      </div>
    );
  }

  return (
    <main className="flex min-h-screen bg-slate-50">
      {/* Brand panel */}
      <section className="relative hidden w-1/2 flex-col justify-between overflow-hidden bg-gradient-to-br from-blue-700 via-blue-600 to-indigo-700 p-12 text-white lg:flex">
        <div className="absolute -right-24 -top-24 h-72 w-72 rounded-full bg-white/10" />
        <div className="absolute -bottom-32 -left-16 h-80 w-80 rounded-full bg-white/10" />
        <div className="relative flex items-center gap-3">
          <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-white/20 text-xl font-bold">U</div>
          <span className="text-lg font-semibold">UET Department Assistant</span>
        </div>
        <div className="relative">
          <h1 className="text-4xl font-bold leading-tight">
            Your department,
            <br />
            answering 24/7.
          </h1>
          <p className="mt-4 max-w-md text-blue-100">
            Ask about fees, attendance, courses and policies. Every answer comes from verified Computer
            Engineering department documents.
          </p>
          <ul className="mt-8 space-y-3 text-blue-50">
            {["Answers with source references", "English, Urdu and Roman Urdu", "Private chat history, only for you"].map(
              (t) => (
                <li key={t} className="flex items-center gap-3">
                  <span className="flex h-6 w-6 items-center justify-center rounded-full bg-white/20 text-sm">✓</span>
                  {t}
                </li>
              ),
            )}
          </ul>
        </div>
        <p className="relative text-sm text-blue-100">Computer Engineering Department, UET Lahore</p>
      </section>

      {/* Form panel */}
      <section className="flex w-full items-center justify-center px-5 py-10 lg:w-1/2">
        <div className="w-full max-w-md">
          <div className="rounded-3xl border border-slate-200 bg-white p-8 shadow-xl shadow-slate-200/60">
            <div className="mb-6 text-center">
              <h2 className="text-2xl font-bold text-slate-900">{titles[mode][0]}</h2>
              <p className="mt-1 text-slate-500">{titles[mode][1]}</p>
            </div>

            {(mode === "login" || mode === "signup") && (
              <div className="mb-6 grid grid-cols-2 gap-1 rounded-xl bg-slate-100 p-1">
                {(
                  [
                    ["login", "Login"],
                    ["signup", "Create account"],
                  ] as [Mode, string][]
                ).map(([m, l]) => (
                  <button
                    key={m}
                    type="button"
                    onClick={() => switchMode(m)}
                    className={`rounded-lg py-2.5 text-sm font-semibold transition ${
                      mode === m ? "bg-white text-slate-900 shadow" : "text-slate-500 hover:text-slate-700"
                    }`}
                  >
                    {l}
                  </button>
                ))}
              </div>
            )}

            {(mode === "login" || mode === "signup") && (
              <>
                <button
                  type="button"
                  onClick={handleGoogleLogin}
                  disabled={googleLoading}
                  className="flex w-full items-center justify-center gap-3 rounded-xl border border-slate-300 bg-white py-3 font-semibold text-slate-700 transition hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-70"
                >
                  {googleLoading ? <Spinner /> : <GoogleIcon />} Continue with Google
                </button>
                <div className="my-5 flex items-center gap-3 text-xs uppercase tracking-wide text-slate-400">
                  <span className="h-px flex-1 bg-slate-200" /> or with email{" "}
                  <span className="h-px flex-1 bg-slate-200" />
                </div>
              </>
            )}

            <form onSubmit={handleSubmit} className="space-y-4">
              {mode === "signup" && (
                <>
                  <div>
                    <label className="mb-1.5 block text-sm font-semibold text-slate-700">Full name</label>
                    <input
                      value={fullName}
                      onChange={(e) => setFullName(e.target.value)}
                      autoComplete="name"
                      placeholder="Your full name"
                      className={inputCls}
                    />
                  </div>
                  <div>
                    <label className="mb-1.5 block text-sm font-semibold text-slate-700">Student ID</label>
                    <input
                      value={studentId}
                      onChange={(e) => setStudentId(e.target.value)}
                      autoComplete="off"
                      placeholder="e.g. 2024-CE-123"
                      className={inputCls}
                    />
                  </div>
                </>
              )}

              <div>
                <label className="mb-1.5 block text-sm font-semibold text-slate-700">Email address</label>
                <input
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  required
                  autoComplete="email"
                  placeholder="your.email@student.uet.edu.pk"
                  className={inputCls}
                />
              </div>

              {needsPassword && (
                <div>
                  <PasswordField
                    label="Password"
                    value={password}
                    onChange={setPassword}
                    auto={mode === "login" ? "current-password" : "new-password"}
                  />
                  {mode === "login" && (
                    <div className="mt-2 text-right">
                      <button
                        type="button"
                        onClick={() => switchMode("reset")}
                        className="text-sm font-semibold text-blue-600 hover:text-blue-800"
                      >
                        Forgot password?
                      </button>
                    </div>
                  )}
                  {needsConfirm && password && (
                    <div className="mt-2 flex gap-1.5">
                      {[1, 2, 3, 4].map((i) => (
                        <span key={i} className={`h-1.5 flex-1 rounded-full ${i <= score ? barColor : "bg-slate-200"}`} />
                      ))}
                    </div>
                  )}
                </div>
              )}

              {needsConfirm && (
                <PasswordField label="Confirm password" value={confirm} onChange={setConfirm} auto="new-password" />
              )}

              {err && (
                <p role="alert" className="rounded-lg bg-red-50 px-4 py-3 text-sm text-red-700">
                  {err}
                </p>
              )}
              {msg && <p className="rounded-lg bg-green-50 px-4 py-3 text-sm text-green-700">{msg}</p>}

              <button
                type="submit"
                disabled={loading}
                className="flex w-full items-center justify-center gap-2 rounded-xl bg-blue-600 py-3.5 text-lg font-semibold text-white shadow-lg shadow-blue-600/30 transition hover:bg-blue-700 disabled:cursor-not-allowed disabled:opacity-70"
              >
                {loading && <Spinner />} {submitLabel}
              </button>

              {mode === "reset" && (
                <button
                  type="button"
                  onClick={() => switchMode("login")}
                  className="w-full text-center text-sm font-semibold text-slate-600 hover:text-slate-900"
                >
                  Back to login
                </button>
              )}
            </form>
          </div>
          <p className="mt-6 text-center text-xs text-slate-400">
            By continuing you agree to use this assistant for academic information only.
          </p>
        </div>
      </section>
    </main>
  );
}
