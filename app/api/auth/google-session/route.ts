import { cookies } from "next/headers";
import { hash } from "bcryptjs";
import { randomBytes } from "crypto";
import { NextRequest, NextResponse } from "next/server";

import { SESSION_COOKIE, sessionCookieOptions, signSession } from "@/lib/auth";
import { createAdminClient } from "@/lib/supabase/admin";

export async function POST(req: NextRequest) {
  const authHeader = req.headers.get("authorization") || "";
  const token = authHeader.startsWith("Bearer ") ? authHeader.slice(7) : "";

  if (!token) {
    return NextResponse.json({ error: "Missing session." }, { status: 401 });
  }

  const admin = createAdminClient();

  // Verify this is a real, current Supabase session (from Google sign-in).
  const { data: userData, error: userError } = await admin.auth.getUser(token);
  if (userError || !userData.user?.email) {
    return NextResponse.json({ error: "Invalid or expired session." }, { status: 401 });
  }
  const email = userData.user.email.toLowerCase();
  const fullName =
    (userData.user.user_metadata?.full_name as string | undefined) ??
    (userData.user.user_metadata?.name as string | undefined) ??
    null;

  // Find or create the matching row in our own `users` table — this is the
  // table your custom JWT login/role system actually reads from.
  const { data: existing, error: lookupError } = await admin
    .from("users")
    .select("id, email, role")
    .eq("email", email)
    .maybeSingle();

  if (lookupError) {
    return NextResponse.json({ error: "Could not look up account." }, { status: 500 });
  }

  let user = existing;

  if (!user) {
    // Google users don't set a password here, so store an unusable random
    // placeholder hash. They can still use "forgot password" later to set a
    // real one if they ever want to log in without Google.
    const placeholderPassword = randomBytes(32).toString("hex");
    const passwordHash = await hash(placeholderPassword, 10);

    const { data: created, error: insertError } = await admin
      .from("users")
      .insert({
        email,
        password_hash: passwordHash,
        full_name: fullName,
        role: "student",
      })
      .select("id, email, role")
      .single();

    if (insertError || !created) {
      // Race condition: another request created the same row first — just re-fetch.
      const { data: retry } = await admin
        .from("users")
        .select("id, email, role")
        .eq("email", email)
        .maybeSingle();
      if (!retry) {
        return NextResponse.json({ error: "Could not create the account." }, { status: 500 });
      }
      user = retry;
    } else {
      user = created;
    }
  }

  const sessionToken = await signSession({
    id: user.id,
    email: user.email,
    role: user.role,
  });
  (await cookies()).set(SESSION_COOKIE, sessionToken, sessionCookieOptions());

  return NextResponse.json({ ok: true });
}
