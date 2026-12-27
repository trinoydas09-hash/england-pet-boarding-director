import type { Metadata } from "next";
import Link from "next/link";
import { LockKeyhole, PawPrint, ShieldCheck } from "lucide-react";
import { requestAdminPasswordRecovery } from "../actions";

export const metadata: Metadata = {
  title: "Recover administrator access | PawStay",
  robots: { index: false, follow: false }
};

export default async function AdminRecoveryRequestPage({
  searchParams
}: {
  searchParams: Promise<{ sent?: string; error?: string }>
}) {
  const params = await searchParams;
  const sent = params.sent === "1";
  const errorMessage = params.error === "invalid-email"
    ? "Enter a valid email address."
    : params.error === "unavailable"
      ? "The recovery request could not be processed. Check the allowed redirect URL and email settings, then try again."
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
          <h1>Account<br/><em>recovery.</em></h1>
          <p>Recover access to the existing PawStay administrator account using its registered email inbox.</p>
          <small><LockKeyhole size={14}/> Secure password recovery</small>
        </div>
        <div className="admin-login-card">
          <span className="eyebrow">ADMINISTRATOR PORTAL</span>
          <h2>Reset your password</h2>
          {sent ? (
            <div className="auth-message" role="status">
              If that address is linked to an account, a recovery email will be sent. Check the inbox and spam folder. The reset link returns to PawStay to set a new password.
            </div>
          ) : (
            <>
              <p>Enter the email address associated with the existing admin account.</p>
              <form action={requestAdminPasswordRecovery}>
                <label className="auth-field"><span>EMAIL ADDRESS</span><div><input name="email" type="email" required autoComplete="email" placeholder="admin@example.com"/></div></label>
                <button className="auth-submit" type="submit">Send recovery email</button>
              </form>
              {errorMessage && <div className="auth-message" role="alert">{errorMessage}</div>}
            </>
          )}
          <Link className="admin-provider-link" href="/admin/login">Back to admin login</Link>
        </div>
      </section>
    </main>
  );
}
