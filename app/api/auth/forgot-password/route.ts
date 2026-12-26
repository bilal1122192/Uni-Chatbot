import { NextRequest, NextResponse } from "next/server";
import { createAdminClient } from "@/lib/supabase/admin";
import { rateLimit } from "@/lib/rate-limit";

const supabaseAdmin = createAdminClient();

export async function POST(req: NextRequest) {
  const ip = req.headers.get("x-forwarded-for")?.split(",")[0]?.trim() ?? "unknown";
  const limited = rateLimit(`forgot-password:${ip}`);
  if (!limited.ok) {
    return NextResponse.json(
      { error: "Too many attempts. Try again later." },
      { status: 429, headers: { "Retry-After": String(limited.retryAfterSeconds) } },
    );
  }

  const body = await req.json().catch(() => null);
  const email = typeof body?.email === "string" ? body.email.trim().toLowerCase() : "";

  if (!email) {
    return NextResponse.json({ error: "Email is required." }, { status: 400 });
  }

  const origin = req.nextUrl.origin;

  // This sends Supabase's built-in reset email (uses Supabase's default
  // email sending — no extra service needed, though it's rate-limited on
  // the free tier; add your own SMTP in Supabase settings for real volume).
  const { error } = await supabaseAdmin.auth.resetPasswordForEmail(email, {
    redirectTo: `${origin}/reset-password`,
  });

  // Deliberately do not reveal whether the email exists or whether sending
  // failed for "not found" reasons — always return success-shaped response.
  // Only log real errors for your own debugging.
  if (error && !error.message.toLowerCase().includes("not found")) {
    console.error("resetPasswordForEmail error:", error.message);
  }

  return NextResponse.json({ ok: true });
}
