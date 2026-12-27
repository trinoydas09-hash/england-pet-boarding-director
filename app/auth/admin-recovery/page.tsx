import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { LockKeyhole, PawPrint, ShieldCheck } from "lucide-react";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { updateAdminPassword } from "./actions";

export const dynamic = "force-dynamic";
export const metadata: Metadata = {
  title: "Set a new administrator password | PawStay",
  robots: { index: false, follow: false }
};

export default async function AdminRecoveryPage({
  searchParams
}: {
  searchParams: Promise<{ error?: string }>
}) {
  const params = await searchParams;
  const supabase = await createSupabaseServerClient();
  if (!supabase) redirect("/admin/login?error=configuration");

  const { data: { user }, error } = await supabase.auth.getUser();
  if (error || !user || user.app_metadata?.role !== "admin") {
    redirect("/admin/login?error=recovery-session");
  }

  const message = params.error === "weak-password"
    ? "Use a password with at least 12 characters."
    : params.error === "password-mismatch"
      ? "The two passwords do not match."
      : params.error === "update-failed"
        ? "The password could not be updated. Request a new recovery email and try again."
        : "";

  return (
    <main className="admin-login-page">
      <header className="directory-header">
        <Link className="brand" href="/"><span className="brand-mark"><PawPrint size={19}/></span><span>pawstay<span className="brand-period">.</span></span></Link>
        <Link href="/" className="back-home">Back to website</Link>
      </header>
      <section className="admin-login-shell">
        <div className="admin-login-brand">
          <span className="admin-login-icon"><ShieldCheck size={24}/></span>
          <span className="eyebrow light">PAWSTAY CONTROL CENTRE</span>
          <h1>Choose a<br/><em>new password.</em></h1>
          <p>Only the existing administrator account can use this recovery session. Multi-factor verification remains enabled.</p>
          <small><LockKeyhole size={14}/> MFA protection stays on</small>
        </div>
        <div className="admin-login-card">
          <span className="eyebrow">ADMINISTRATOR PORTAL</span>
          <h2>Set a new password</h2>
          <p>Choose at least 12 characters. You will sign in again and complete MFA after saving.</p>
          <form action={updateAdminPassword}>
            <label className="auth-field"><span>NEW PASSWORD</span><div><input name="password" type="password" required minLength={12} autoComplete="new-password" placeholder="At least 12 characters"/></div></label>
            <label className="auth-field"><span>CONFIRM NEW PASSWORD</span><div><input name="confirmPassword" type="password" required minLength={12} autoComplete="new-password" placeholder="Enter it again"/></div></label>
            <button className="auth-submit" type="submit">Update password</button>
          </form>
          {message && <div className="auth-message" role="alert">{message}</div>}
          <Link className="admin-provider-link" href="/admin/login">Back to admin login</Link>
        </div>
      </section>
    </main>
  );
}
