"use server";

import { redirect } from "next/navigation";
import { createSupabaseServerClient } from "@/lib/supabase/server";

const PRODUCTION_ORIGIN = "https://england-pet-boarding-directory.vercel.app";

export async function requestAdminPasswordRecovery(formData: FormData) {
  const email = String(formData.get("email") ?? "").trim().toLowerCase();
  if (!email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    redirect("/auth/admin-recovery/request?error=invalid-email");
  }

  const supabase = await createSupabaseServerClient();
  if (!supabase) redirect("/auth/admin-recovery/request?error=unavailable");

  // Always use the canonical production callback. The URL must be present in
  // Supabase Auth's allowed redirect URLs before recovery emails are sent.
  const redirectTo = new URL(
    "/auth/callback?next=%2Fauth%2Fadmin-recovery",
    PRODUCTION_ORIGIN
  ).toString();

  const { error } = await supabase.auth.resetPasswordForEmail(email, { redirectTo });

  // Do not reveal whether an email belongs to an account.
  if (error) redirect("/auth/admin-recovery/request?error=unavailable");
  redirect("/auth/admin-recovery/request?sent=1");
}

export async function updateAdminPassword(formData: FormData) {
  const password = String(formData.get("password") ?? "");
  const confirmPassword = String(formData.get("confirmPassword") ?? "");

  if (password.length < 12) redirect("/auth/admin-recovery?error=weak-password");
  if (password !== confirmPassword) redirect("/auth/admin-recovery?error=password-mismatch");

  const supabase = await createSupabaseServerClient();
  if (!supabase) redirect("/admin/login?error=configuration");

  const { data: { user }, error: userError } = await supabase.auth.getUser();
  if (userError || !user || user.app_metadata?.role !== "admin") {
    await supabase.auth.signOut();
    redirect("/admin/login?error=recovery-session");
  }

  const { error } = await supabase.auth.updateUser({ password });
  if (error) redirect("/auth/admin-recovery?error=update-failed");

  // End the recovery session; normal login and MFA are still required.
  await supabase.auth.signOut();
  redirect("/admin/login?success=password-updated");
}
