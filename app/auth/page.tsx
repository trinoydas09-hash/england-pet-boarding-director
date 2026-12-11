"use client";

import { type FormEvent, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { PawPrint, ArrowLeft, Mail, Lock, UserRound } from "lucide-react";
import { createSupabaseBrowserClient } from "@/lib/supabase/browser";

export default function AuthPage() {
  const router = useRouter();
  const [mode, setMode] = useState<"signin" | "signup">("signup");
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setBusy(true);
    setMessage("");
    const requestedNext = new URLSearchParams(window.location.search).get("next") || "/dashboard";
    const next = requestedNext.startsWith("/") && !requestedNext.startsWith("//") ? requestedNext : "/dashboard";
    try {
      const supabase = createSupabaseBrowserClient();
      if (mode === "signup") {
        const { data, error } = await supabase.auth.signUp({
          email,
          password,
          options: {
            data: { display_name: name.trim() },
            emailRedirectTo: `${window.location.origin}/auth/callback?next=${encodeURIComponent(next)}`
          }
        });
        if (error) throw error;
        if (data.session) router.replace(next);
        else setMessage("Account created. Check your email to confirm your address, then sign in.");
      } else {
        const { error } = await supabase.auth.signInWithPassword({ email, password });
        if (error) throw error;
        router.replace(next);
        router.refresh();
      }
    } catch (error) {
      setMessage(error instanceof Error ? error.message : "Something went wrong. Please try again.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <main className="auth-page">
      <header className="directory-header">
        <Link className="brand" href="/"><span className="brand-mark"><PawPrint size={19} /></span><span>pawstay<span className="brand-period">.</span></span></Link>
        <Link href="/" className="back-home"><ArrowLeft size={15} /> Back to home</Link>
      </header>
      <section className="auth-shell">
        <div className="auth-story">
          <span className="eyebrow light">PAWSTAY FOR PROVIDERS</span>
          <h1>Good care<br />starts with<br /><em>being found.</em></h1>
          <p>Create a provider account to submit your pet boarding business for review and manage your directory listing.</p>
          <div className="auth-story-note"><PawPrint size={18} /> England-wide pet boarding directory</div>
        </div>
        <div className="auth-card">
          <div className="auth-tabs">
            <button type="button" className={mode === "signup" ? "active" : ""} onClick={() => {setMode("signup");setMessage("");}}>Create account</button>
            <button type="button" className={mode === "signin" ? "active" : ""} onClick={() => {setMode("signin");setMessage("");}}>Sign in</button>
          </div>
          <h2>{mode === "signup" ? "Join PawStay" : "Welcome back"}</h2>
          <p>{mode === "signup" ? "Set up an account for your boarding business." : "Sign in to manage your provider listing."}</p>
          <form onSubmit={handleSubmit}>
            {mode === "signup" && <label className="auth-field"><span>YOUR NAME</span><div><UserRound size={16}/><input required minLength={2} value={name} onChange={(e)=>setName(e.target.value)} placeholder="Full name"/></div></label>}
            <label className="auth-field"><span>EMAIL ADDRESS</span><div><Mail size={16}/><input required type="email" autoComplete="email" value={email} onChange={(e)=>setEmail(e.target.value)} placeholder="you@example.com"/></div></label>
            <label className="auth-field"><span>PASSWORD</span><div><Lock size={16}/><input required type="password" minLength={8} autoComplete={mode === "signup" ? "new-password" : "current-password"} value={password} onChange={(e)=>setPassword(e.target.value)} placeholder="At least 8 characters"/></div></label>
            <button className="auth-submit" disabled={busy}>{busy ? "Please wait…" : mode === "signup" ? "Create provider account" : "Sign in to dashboard"}</button>
          </form>
          {message && <div className="auth-message" role="status">{message}</div>}
          <small>Creating an account does not automatically publish or verify a business listing. Every submission is reviewed.</small>
        </div>
      </section>
    </main>
  );
}
