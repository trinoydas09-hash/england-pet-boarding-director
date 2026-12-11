import Link from "next/link";
import { ArrowRight, CheckCircle2, PawPrint, ShieldCheck } from "lucide-react";

export const metadata = {
  title: "For pet boarding businesses | PawStay",
  description: "Introduce your pet boarding business to pet owners across England with PawStay.",
  alternates: { canonical: "/for-businesses" },
  openGraph: {
    type: "website",
    title: "For pet boarding businesses | PawStay",
    description: "Introduce your pet boarding business to pet owners across England with PawStay."
  }
};

export default function ForBusinessesPage() {
  return (
    <main className="auth-page">
      <header className="directory-header">
        <Link className="brand" href="/"><span className="brand-mark"><PawPrint size={19}/></span><span>pawstay<span className="brand-period">.</span></span></Link>
        <Link href="/" className="back-home">Back to home</Link>
      </header>
      <section className="for-businesses-hero">
        <span className="eyebrow">FOR PET BOARDING BUSINESSES</span>
        <h1>Help the right pet owners<br/><em>find your business.</em></h1>
        <p>Create a provider account and submit your business details for review. PawStay is building an England-wide directory for pet boarding services.</p>
        <Link className="for-businesses-cta" href="/auth">Create provider account <ArrowRight size={17}/></Link>
        <div className="for-businesses-points">
          <span><CheckCircle2 size={16}/> Submit a business listing</span>
          <span><ShieldCheck size={16}/> Reviewed before publication</span>
          <span><PawPrint size={16}/> Built for pet care providers</span>
        </div>
      </section>
      <section className="for-businesses-steps">
        <article><b>01</b><h2>Create an account</h2><p>Register with your business email and confirm your address.</p></article>
        <article><b>02</b><h2>Submit your details</h2><p>Add your location, services, pets accepted and business description.</p></article>
        <article><b>03</b><h2>Review and approval</h2><p>Your listing stays private until PawStay completes its review.</p></article>
      </section>
    </main>
  );
}
