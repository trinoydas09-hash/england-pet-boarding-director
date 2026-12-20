"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import Image from "next/image";
import { ShieldCheck, KeyRound, LoaderCircle } from "lucide-react";
import { createSupabaseBrowserClient } from "@/lib/supabase/browser";

type TotpFactor = { id: string; status: string; friendly_name?: string };

export default function AdminMfaPage() {
  const router = useRouter();
  const [loading, setLoading] = useState(true);
  const [working, setWorking] = useState(false);
  const [mode, setMode] = useState<"setup" | "challenge">("setup");
  const [factor, setFactor] = useState<TotpFactor | null>(null);
  const [qrCode, setQrCode] = useState("");
  const [secret, setSecret] = useState("");
  const [code, setCode] = useState("");
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");

  useEffect(() => {
    let active = true;
    const init = async () => {
      try {
        const supabase = createSupabaseBrowserClient();
        const { data: userData, error: userError } = await supabase.auth.getUser();
        if (userError || userData.user?.app_metadata?.role !== "admin") {
          router.replace("/admin/login?error=not-admin");
          return;
        }
        const { data: factorData, error: factorError } = await supabase.auth.mfa.listFactors();
        if (factorError) throw factorError;
        const verified = factorData.totp[0];
        if (verified) {
          const { data: aalData, error: aalError } = await supabase.auth.mfa.getAuthenticatorAssuranceLevel();
          if (aalError) throw aalError;
          if (aalData.currentLevel === "aal2") {
            router.replace("/admin");
            return;
          }
          if (active) {
            setFactor(verified);
            setMode("challenge");
          }
        } else {
          const pending = factorData.all.find((item) => item.factor_type === "totp" && item.status === "unverified");
          if (pending) {
            await supabase.auth.mfa.unenroll({ factorId: pending.id });
          }
          const { data: enrolled, error: enrollError } = await supabase.auth.mfa.enroll({
            factorType: "totp",
            friendlyName: "PawStay Admin Authenticator"
          });
          if (enrollError) throw enrollError;
          if (active) {
            setFactor({ id: enrolled.id, status: "unverified", friendly_name: enrolled.friendly_name });
            setQrCode(enrolled.totp.qr_code);
            setSecret(enrolled.totp.secret);
            setMode("setup");
          }
        }
      } catch (e) {
        if (active) setError(e instanceof Error ? e.message : "Could not prepare two-factor authentication.");
      } finally {
        if (active) setLoading(false);
      }
    };
    void init();
    return () => { active = false; };
  }, [router]);

  async function verifyCode() {
    if (!factor || !/^\d{6}$/.test(code.trim())) {
      setError("Enter the current 6-digit code from your authenticator app.");
      return;
    }
    setWorking(true);
    setError("");
    setNotice("");
    try {
      const supabase = createSupabaseBrowserClient();
      const { data: challenge, error: challengeError } = await supabase.auth.mfa.challenge({ factorId: factor.id });
      if (challengeError) throw challengeError;
      const { error: verifyError } = await supabase.auth.mfa.verify({
        factorId: factor.id,
        challengeId: challenge.id,
        code: code.trim()
      });
      if (verifyError) throw verifyError;
      await supabase.auth.refreshSession();
      router.replace("/admin");
      router.refresh();
    } catch (e) {
      setError(e instanceof Error ? e.message : "The verification code could not be confirmed. Try again.");
    } finally {
      setWorking(false);
    }
  }

  async function signOut() {
    const supabase = createSupabaseBrowserClient();
    await supabase.auth.signOut();
    router.replace("/admin/login");
  }

  return (
    <main className="admin-login-page">
      <header className="directory-header">
        <Link className="brand" href="/"><span className="brand-mark"><ShieldCheck size={19}/></span><span>pawstay<span className="brand-period">.</span></span></Link>
        <button className="back-home" type="button" onClick={signOut}>Sign out</button>
      </header>
      <section className="admin-login-shell">
        <div className="admin-login-brand">
          <span className="admin-login-icon"><ShieldCheck size={24}/></span>
          <span className="eyebrow light">PAWSTAY ADMIN SECURITY</span>
          <h1>Two-step<br/><em>verification.</em></h1>
          <p>Admin access requires a verified authenticator code in addition to your password.</p>
          <small><KeyRound size={14}/> TOTP authenticator protection</small>
        </div>
        <div className="admin-login-card">
          <span className="eyebrow">ADMINISTRATOR · TRINOYADMIN</span>
          <h2>{mode === "setup" ? "Set up your authenticator" : "Verify it’s you"}</h2>
          {loading ? <p><LoaderCircle size={15}/> Preparing secure verification…</p> : mode === "setup" ? (
            <>
              <p>Scan this QR code using Google Authenticator, Microsoft Authenticator, or another TOTP app. Keep the setup key private.</p>
              {qrCode && <div style={{display:"grid",placeItems:"center",padding:14,background:"#f7f7f2",margin:"14px 0"}}><Image src={qrCode} alt="Authenticator setup QR code" width={210} height={210} unoptimized/></div>}
              <label className="auth-field"><span>MANUAL SETUP KEY</span><div><input readOnly value={secret} onFocus={(event)=>event.currentTarget.select()}/></div></label>
              <p>After adding PawStay to your authenticator app, enter the 6-digit code below to finish setup.</p>
            </>
          ) : <p>Enter the current 6-digit code from your authenticator app to continue to the admin dashboard.</p>}
          {!loading && <form onSubmit={(event)=>{event.preventDefault(); void verifyCode();}}>
            <label className="auth-field"><span>AUTHENTICATOR CODE</span><div><input inputMode="numeric" autoComplete="one-time-code" pattern="[0-9]{6}" maxLength={6} value={code} onChange={(event)=>setCode(event.target.value.replace(/\D/g,"").slice(0,6))} placeholder="000000" required/></div></label>
            <button className="auth-submit" type="submit" disabled={working || code.length!==6}>{working ? "Verifying…" : mode === "setup" ? "Enable 2FA & continue" : "Verify & continue"}</button>
          </form>}
          {error && <div className="auth-message" role="alert">{error}</div>}
          {notice && <div className="auth-message" role="status">{notice}</div>}
          <small>Never share your authenticator code or setup key. If you lose your authenticator, the project owner will need to verify your identity and reset the MFA factor in Supabase before you can sign in again.</small>
        </div>
      </section>
    </main>
  );
}
