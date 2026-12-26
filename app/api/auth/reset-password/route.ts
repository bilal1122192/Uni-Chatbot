import { NextRequest, NextResponse } from "next/server";
import { hash } from "bcryptjs";
import { createAdminClient } from "@/lib/supabase/admin";

const supabaseAdmin = createAdminClient();

export async function POST(req: NextRequest) {
  const authHeader = req.headers.get("authorization") || "";
  const token = authHeader.startsWith("Bearer ") ? authHeader.slice(7) : "";

  if (!token) {
    return NextResponse.json({ error: "Missing or invalid session." }, { status: 401 });
  }

  const body = await req.json().catch(() => null);
  const password = typeof body?.password === "string" ? body.password : "";
  if (password.length < 8) {
    return NextResponse.json(
      { error: "Password must be at least 8 characters." },
      { status: 400 },
    );
  }

  // Verify the recovery token and get the user it belongs to.
  const { data: userData, error: userError } = await supabaseAdmin.auth.getUser(token);
  if (userError || !userData.user?.email) {
    return NextResponse.json({ error: "Invalid or expired session." }, { status: 401 });
  }
  const email = userData.user.email.toLowerCase();
  const supabaseAuthUserId = userData.user.id;

  // 1. Update the password in Supabase Auth itself.
  const { error: updateAuthError } = await supabaseAdmin.auth.admin.updateUserById(
    supabaseAuthUserId,
    { password },
  );
  if (updateAuthError) {
    return NextResponse.json({ error: "Could not update password." }, { status: 500 });
  }

  // 2. Keep your custom `users` table (used by the app's own JWT login) in sync.
  const newHash = await hash(password, 10);
  const { error: updateTableError } = await supabaseAdmin
    .from("users")
    .update({ password_hash: newHash })
    .eq("email", email);

  if (updateTableError) {
    console.error("Failed to sync password_hash:", updateTableError.message);
    return NextResponse.json(
      { error: "Password updated, but something went wrong finishing the sync." },
      { status: 500 },
    );
  }

  return NextResponse.json({ ok: true });
}
