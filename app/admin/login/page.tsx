import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { LockKeyhole, PawPrint, ShieldCheck } from "lucide-react";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { signInAdmin } from "./actions";

export const metadata: Metadata = {
  title: "Administrator sign in | PawStay",
  robots: { index: false, follow: false }
};

export default async function AdminLoginPage({ searchParams }: { searchParams: Promise<{ error?: string; success?: string }> }) {
  const params = await searchParams;
  const supabase = await createSupabaseServerClient();
  if (supabase) {
    const { data: { user } } = await supabase.auth.getUser();
    if (user?.app_metadata?.role === "admin") redirect("/admin");
  }

  const message = params.success === "password-updated"
    ? "Password updated. Sign in with your new password, then complete administrator MFA verification."
    : params.error === "not-admin"
      ? "This account does not have administrator access. Sign in with an authorised PawStay admin account."
      : params.error === "configuration"
        ? "Authentication is not configured. Please contact the site administrator."
        : params.error
          ? "Email or password is incorrect. Please try again."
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
          <h1>Administrator<br/><em>access.</em></h1>
          <p>Secure access for authorised PawStay administrators. Provider accounts cannot access this area.</p>
          <small><LockKeyhole size={14}/> Protected administrator sign-in</small>
        </div>
        <div className="admin-login-card">
          <span className="eyebrow">ADMINISTRATOR PORTAL</span>
          <div className="billing-admin-user"><ShieldCheck size={13}/> Admin username: <strong>trinoyadmin</strong></div>
          <h2>Welcome back</h2>
          <p>Sign in with the email and password linked to the authorised admin account.</p>
          <form action={signInAdmin}>
            <label className="auth-field"><span>EMAIL ADDRESS</span><div><input name="email" type="email" required autoComplete="username" placeholder="admin@example.com"/></div></label>
            <label className="auth-field"><span>PASSWORD</span><div><input name="password" type="password" required autoComplete="current-password" placeholder="Your password"/></div></label>
            <button className="auth-submit" type="submit">Sign in to admin</button>
          </form>
          {message && <div className="auth-message" role="status">{message}</div>}
          <p className="admin-recovery-link"><Link href="/auth/admin-recovery/request">Forgot your admin email password?</Link></p>
          <small>Administrator permissions are assigned by a trusted project administrator. There is no public admin registration.</small>
          <Link className="admin-provider-link" href="/auth">Provider account sign in</Link>
        </div>
      </section>
    </main>
  );
}
