import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft, Check, Heart, MapPin, PawPrint, ShieldCheck } from "lucide-react";
import { getDirectoryProvider, providers } from "@/lib/providers";

export function generateStaticParams() {
  return providers.map((provider) => ({ slug: provider.slug }));
}

export async function generateMetadata({
  params
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const provider = await getDirectoryProvider(slug);
  const title = provider ? `${provider.name} | PawStay` : "Provider not found | PawStay";
  const description = provider?.description ?? "PawStay pet boarding provider profile.";

  return {
    title,
    description,
    alternates: provider && !provider.sample
      ? { canonical: `/providers/${encodeURIComponent(provider.slug)}` }
      : undefined,
    robots: {
      index: Boolean(provider && !provider.sample),
      follow: Boolean(provider && !provider.sample)
    },
    openGraph: {
      type: "website",
      title,
      description
    }
  };
}

export default async function ProviderProfilePage({
  params
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const provider = await getDirectoryProvider(slug);
  if (!provider) notFound();

  return (
    <main className="profile-page">
      <header className="directory-header">
        <Link className="brand" href="/"><span className="brand-mark"><PawPrint size={19} /></span><span>pawstay<span className="brand-period">.</span></span></Link>
        <Link href="/search" className="back-home"><ArrowLeft size={15} /> Back to results</Link>
      </header>
      <section className="profile-hero">
        <div className="profile-cover"><div className="profile-cover-art"><PawPrint size={76} /></div><span>{provider.sample ? "DEMO PROFILE · NOT A REAL BUSINESS" : "PAWSTAY DIRECTORY PROVIDER"}</span></div>
        <div className="profile-heading">
          <div><div className="provider-location"><MapPin size={14} /> {provider.town}, {provider.county}</div><h1>{provider.name}</h1><p>{provider.service} · {provider.petTypes.join(", ")}</p></div>
          <div className="sample-pill"><ShieldCheck size={15} /> {provider.sample ? "Sample profile" : "Verified listing"}</div>
        </div>
      </section>
      <section className="profile-content">
        <div className="profile-main">
          <div className="profile-panel"><span className="eyebrow">ABOUT THIS LISTING</span><h2>A place to feel at home.</h2><p>{provider.description}</p><p>{provider.sample ? "This page is populated with fictional preview content so the PawStay profile layout can be tested before real businesses are onboarded." : "This provider listing has passed PawStay directory moderation."}</p></div>
          <div className="profile-panel"><span className="eyebrow">SERVICE HIGHLIGHTS</span><h2>What this example includes</h2><ul className="feature-list">{provider.features.map((feature) => <li key={feature}><Check size={16} /> {feature}</li>)}</ul></div>
          {provider.sample ? <div className="profile-warning"><ShieldCheck size={18} /><div><b>Important: this is not a verified provider.</b><p>No booking, availability, identity or service checks have been performed. Do not use this example profile to arrange pet care.</p></div></div> : null}
        </div>
        <aside className="profile-aside"><span className="eyebrow">EXAMPLE RATE</span><div className="profile-price">£{provider.priceFrom}<small> / night</small></div><p>{provider.sample ? "Illustrative price only. Not a real quote." : "Contact the provider to confirm current prices and availability."}</p><button disabled type="button">{provider.sample ? "Enquiries coming soon" : "Contact options coming soon"}</button><div className="aside-note"><Heart size={15} /> Real provider contact and enquiry features will be added after verification and database integration.</div></aside>
      </section>
      <footer className="directory-footer"><Link className="brand" href="/"><span className="brand-mark"><PawPrint size={17} /></span><span>pawstay<span className="brand-period">.</span></span></Link><span>Directory preview · Sample data only</span></footer>
    </main>
  );
}