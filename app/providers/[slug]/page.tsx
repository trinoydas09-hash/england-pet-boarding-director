import Link from "next/link";
import Image from "next/image";
import { notFound } from "next/navigation";
import { ArrowLeft, Check, ExternalLink, Heart, MapPin, PawPrint, ShieldCheck, Phone, Mail, Globe, BadgeCheck } from "lucide-react";
import { getDirectoryProvider, providers } from "@/lib/providers";
import { createProviderClaimRequest, submitProviderEnquiry } from "@/app/actions";

export const dynamic = "force-dynamic";

export function generateStaticParams() {
  return providers.map((provider) => ({ slug: provider.slug }));
}

const safeExternalUrl = (value: string) => {
  try { const url = new URL(value); return ["https:", "http:"].includes(url.protocol) ? url.toString() : null; }
  catch { return null; }
};

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const provider = await getDirectoryProvider(slug);
  const title = provider ? provider.name : "Provider not found";
  const description = provider?.description || "Explore pet boarding business details on PawStay.";
  return {
    title, description,
    alternates: provider && !provider.sample ? { canonical: `/providers/${encodeURIComponent(provider.slug)}` } : undefined,
    robots: { index: Boolean(provider && !provider.sample), follow: Boolean(provider && !provider.sample) },
    openGraph: { type: "website", title, description, images: provider?.photos?.[0]?.url ? [provider.photos[0].url] : [] },
  };
}

export default async function ProviderProfilePage({ params, searchParams }: {
  params: Promise<{ slug: string }>;
  searchParams: Promise<{ enquiry?: string; claim?: string; error?: string }>;
}) {
  const [{ slug }, query] = await Promise.all([params, searchParams]);
  const provider = await getDirectoryProvider(slug);
  if (!provider) notFound();

  const photos = provider.photos ?? [];
  const verified = !provider.sample && provider.verificationStatus === "verified";
  const socials = Object.entries(provider.socialLinks ?? {}).filter(([, value]) => typeof value === "string" && safeExternalUrl(value));

  return (
    <main className="profile-page">
      <header className="directory-header">
        <Link className="brand" href="/"><span className="brand-mark"><PawPrint size={19}/></span><span>pawstay<span className="brand-period">.</span></span></Link>
        <Link href="/search" className="back-home"><ArrowLeft size={15}/> Back to results</Link>
      </header>

      <section className="profile-hero">
        <div className="profile-cover">
          {photos[0] ? <Image src={photos[0].url} alt={photos[0].alt || provider.name} fill sizes="100vw" priority unoptimized style={{objectFit:"cover"}}/> : <div className="profile-cover-art"><PawPrint size={76}/></div>}
          <span>{provider.sample ? "DEMO PROFILE · NOT A REAL BUSINESS" : "PAWSTAY BUSINESS PROFILE"}</span>
        </div>
        <div className="profile-heading">
          <div><div className="provider-location"><MapPin size={14}/> {provider.town}, {provider.county}</div><h1>{provider.name}</h1><p>{(provider.services?.length ? provider.services : [provider.service]).join(" · ")} · {provider.petTypes.join(", ")}</p></div>
          <div className={verified ? "sample-pill verified-pill" : "sample-pill"}>{verified ? <BadgeCheck size={15}/> : <ShieldCheck size={15}/>} {provider.sample ? "Sample profile" : verified ? "PawStay verified" : "Verification pending"}</div>
        </div>
      </section>

      {query.enquiry === "sent" && <p className="directory-feedback success" role="status">Your enquiry has been sent to this provider.</p>}
      {query.error === "enquiry" && <p className="directory-feedback" role="alert">We could not send your enquiry. Please check the details and try again.</p>}
      {query.error === "enquiry-limit" && <p className="directory-feedback" role="alert">You have reached the enquiry limit for this provider. Please wait 15 minutes before trying again.</p>}
      {query.claim === "submitted" && <p className="directory-feedback success" role="status">Your business claim request has been submitted for review.</p>}
      {query.claim === "failed" && <p className="directory-feedback" role="alert">Your claim request could not be submitted. Please try again.</p>}
      <section className="profile-content">
        <div className="profile-main">
          {provider.sample && <div className="profile-warning"><ShieldCheck size={18}/><div><b>Demonstration profile only.</b><p>This is fictional preview content, not a real provider. It is not searchable and cannot receive enquiries.</p></div></div>}
          <div className="profile-panel"><span className="eyebrow">ABOUT THIS BUSINESS</span><h2>About {provider.name}</h2><p>{provider.description || "The business has not added a description yet."}</p></div>
          {photos.length > 1 && <div className="profile-panel"><span className="eyebrow">BUSINESS PHOTOS</span><div className="profile-photo-grid">{photos.slice(1).map((photo)=><a key={photo.id} href={photo.url} target="_blank" rel="noreferrer"><Image src={photo.url} alt={photo.alt || provider.name} width={520} height={360} style={{width:"100%",height:"180px",objectFit:"cover"}} unoptimized/></a>)}</div></div>}
          <div className="profile-panel"><span className="eyebrow">SERVICES & FACILITIES</span><h2>What they offer</h2><ul className="feature-list">{provider.features.length ? provider.features.map((feature)=><li key={feature}><Check size={16}/>{feature}</li>) : <li>Facilities not supplied yet.</li>}</ul></div>
          <div className="profile-panel"><span className="eyebrow">LOCATION & CONTACT</span><h2>Find and contact the business</h2><div className="profile-contact-list">
            <p><MapPin size={15}/>{provider.address || [provider.town,provider.county].filter(Boolean).join(", ")}{provider.fullPostcode ? `, ${provider.fullPostcode}` : ""}</p>
            {provider.phone && <a href={`tel:${provider.phone}`}><Phone size={15}/>{provider.phone}</a>}
            {provider.email && <a href={`mailto:${provider.email}`}><Mail size={15}/>{provider.email}</a>}
            {provider.website && safeExternalUrl(provider.website) && <a href={safeExternalUrl(provider.website)!} target="_blank" rel="noopener noreferrer"><Globe size={15}/>Visit Official Website <ExternalLink size={12}/></a>}
            {socials.map(([network,url])=><a key={network} href={safeExternalUrl(url)!} target="_blank" rel="noreferrer"><ExternalLink size={13}/>{network}</a>)}
          </div></div>
          <div className="profile-panel"><span className="eyebrow">LICENCE INFORMATION</span><h2>Licensing details</h2>
            {provider.licenceNumber || provider.licensingCouncil ? <div className="profile-contact-list">
              {provider.licenceNumber && <p>Licence number: {provider.licenceNumber}</p>}
              {provider.licensingCouncil && <p>Licensing authority: {provider.licensingCouncil}</p>}
              <p>{provider.licenceCheckedAt ? `Licence information reviewed by PawStay on ${new Date(provider.licenceCheckedAt).toLocaleDateString("en-GB")}` : "Licence details supplied; independent review is not yet recorded."}</p>
            </div> : <p>No licence details have been supplied. Licence requirements vary by activity and local authority.</p>}
          </div>
          {!provider.sample && <div className="profile-panel"><span className="eyebrow">BUSINESS CLAIM</span><h2>Are you the business owner?</h2><p>Submit a claim request. PawStay will review your relationship with this business before changing account ownership.</p><form action={createProviderClaimRequest} className="profile-enquiry-form">
            <input type="hidden" name="listing_id" value={provider.id}/>
            <label>Your full name<input name="claimant_name" required minLength={2}/></label>
            <label>Business email<input name="claimant_email" type="email" required/></label>
            <label>Your role<select name="claimant_role"><option value="owner">Owner</option><option value="manager">Manager</option><option value="authorised representative">Authorised representative</option></select></label>
            <label>Evidence link (optional)<input name="evidence_url" type="url" placeholder="https://…"/></label>
            <label>Additional information<textarea name="message" rows={3} maxLength={3000}/></label>
            <button type="submit">Submit claim request</button>
          </form></div>}
        </div>
        <aside className="profile-aside">
          <span className="eyebrow">STARTING PRICE</span>
          <div className="profile-price">{provider.priceFrom !== null ? `£${Number(provider.priceFrom).toFixed(2)}` : "Ask for a quote"}<small>{provider.priceFrom !== null ? " / night (indicative)" : ""}</small></div>
          <p>Confirm current rates, availability and suitability directly with the provider.</p>
          {verified && <form action={submitProviderEnquiry} className="profile-enquiry-form">
            <input type="hidden" name="listing_id" value={provider.id}/>
            <div aria-hidden="true" style={{ position: "absolute", width: "1px", height: "1px", padding: 0, margin: "-1px", overflow: "hidden", clip: "rect(0, 0, 0, 0)", whiteSpace: "nowrap", border: 0 }}>
              <label>Leave this field empty<input name="company_website" type="text" tabIndex={-1} autoComplete="off"/></label>
            </div>
            <label>Your name<input name="sender_name" required minLength={2} maxLength={120}/></label>
            <label>Email<input name="sender_email" type="email" required maxLength={254}/></label>
            <label>Phone (optional)<input name="sender_phone" type="tel" maxLength={40}/></label>
            <label>Message<textarea name="message" rows={4} required minLength={10} maxLength={3000} placeholder="Tell the provider about your pet and dates…"/></label>
            <button type="submit">Send enquiry</button>
          </form>}
          {!verified && <div className="aside-note"><Heart size={15}/> Enquiries are available once the business has completed PawStay verification.</div>}
          {verified && <div className="aside-note"><ShieldCheck size={15}/> PawStay profile review is not a guarantee of service quality or availability.</div>}
        </aside>
      </section>
      <footer className="directory-footer"><Link className="brand" href="/"><span className="brand-mark"><PawPrint size={17}/></span><span>pawstay<span className="brand-period">.</span></span></Link><span>Business information supplied by providers and reviewed by PawStay.</span></footer>
    </main>
  );
}
