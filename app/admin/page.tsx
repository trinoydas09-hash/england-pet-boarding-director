import Link from "next/link";
import { ArrowLeft, BadgeCheck, Building2, CheckCircle2, Clock3, ExternalLink, Filter, PawPrint, Search, ShieldCheck, TrendingUp, XCircle } from "lucide-react";
import { requireAdminAal2 } from "@/lib/supabase/admin";
import { reviewProviderListing, reviewProviderClaimRequest, signOutProvider } from "@/app/actions";

export const metadata = { title: "Admin Dashboard | PawStay", robots: { index: false, follow: false } };

type Listing = {
  id: string;
  business_name: string;
  town: string;
  county: string;
  postcode_area: string;
  description: string;
  pet_types: string[];
  services: string[];
  status: "draft" | "published" | "suspended";
  is_verified: boolean;
  created_at: string;
  contact_email: string | null;
  website_url: string | null;
  price_from: number | null;
  latitude: number | null;
  longitude: number | null;
  photo_url: string | null;
  phone: string | null; full_postcode: string | null; licence_number: string | null;
  licensing_council: string | null; licence_evidence_url: string | null;
  verification_status: "pending" | "verified" | "rejected" | "needs_review";
  verification_reviewed_at: string | null; verification_notes: string | null;
};
type ReviewPhoto = { id: string; listing_id: string; photo_url: string; alt_text: string; sort_order: number };
type Claim = { id: string; listing_id: string; claimant_name: string; claimant_email: string; claimant_role: string; message: string; evidence_url: string | null; status: string; created_at: string; provider_listings: { business_name: string; town: string; county: string } | null };

type AdminParams = { q?: string; status?: string; updated?: string; error?: string };

export default async function AdminPage({ searchParams }: { searchParams: Promise<AdminParams> }) {
  const params = await searchParams;
  const { supabase, user } = await requireAdminAal2();

  const { data, error } = await supabase.from("provider_listings")
    .select("id,business_name,town,county,postcode_area,description,pet_types,services,status,is_verified,created_at,contact_email,website_url,price_from,latitude,longitude,photo_url,phone,full_postcode,licence_number,licensing_council,licence_evidence_url,verification_status,verification_reviewed_at,verification_notes")
    .order("created_at", { ascending: false });
  const listings = (data ?? []) as Listing[];
  const { data: claimData } = await supabase.from("provider_claim_requests").select("id,listing_id,claimant_name,claimant_email,claimant_role,message,evidence_url,status,created_at,provider_listings(business_name,town,county)").order("created_at", { ascending: false });
  const claims = (claimData ?? []) as unknown as Claim[];
  const { data: photoData } = await supabase.from("provider_listing_photos").select("id,listing_id,photo_url,alt_text,sort_order").order("sort_order");
  const reviewPhotos = (photoData ?? []) as ReviewPhoto[];
  const counts = {
    all: listings.length,
    pending: listings.filter((item) => item.verification_status === "pending").length,
    verified: listings.filter((item) => item.verification_status === "verified").length,
    needsReview: listings.filter((item) => item.verification_status === "needs_review").length,
    rejected: listings.filter((item) => item.verification_status === "rejected").length
  };
  const query = (params.q ?? "").trim().toLowerCase();
  const selectedStatus = ["all", "pending", "verified", "rejected", "needs_review"].includes(params.status ?? "") ? params.status ?? "all" : "all";
  const visibleListings = listings.filter((item) => {
    const matchesStatus = selectedStatus === "all" || item.verification_status === selectedStatus;
    const searchable = [item.business_name, item.town, item.county, item.postcode_area, item.contact_email ?? "", item.licence_number ?? "", item.licensing_council ?? ""].join(" ").toLowerCase();
    return matchesStatus && (!query || searchable.includes(query));
  });

  return (
    <main className="dashboard-page admin-page">
      <header className="directory-header">
        <Link className="brand" href="/"><span className="brand-mark"><PawPrint size={19}/></span><span>pawstay<span className="brand-period">.</span></span></Link>
        <div className="admin-header-actions"><Link href="/admin/businesses" className="back-home">Businesses</Link><Link href="/admin/messages" className="back-home">Messages</Link><Link href="/admin/providers" className="back-home">Providers</Link><Link href="/admin/blog" className="back-home">Blog</Link><Link href="/admin/ads" className="back-home">Ads</Link><Link href="/admin/subscriptions" className="back-home">Subscriptions</Link><Link href="/admin/plans" className="back-home">Plans</Link><Link href="/admin/payments" className="back-home"><ShieldCheck size={14}/> Payments</Link><Link href="/dashboard" className="back-home"><ArrowLeft size={14}/> Owner dashboard</Link><form action={signOutProvider}><button className="dashboard-signout">Sign out</button></form></div>
      </header>

      <div className="dashboard-wrap admin-wrap">
        <div className="dashboard-heading admin-heading">
          <div><span className="eyebrow">PAWSTAY CONTROL CENTRE</span><h1>Admin <em>dashboard.</em></h1><p>Manage provider listings, review submissions and protect directory quality across England.</p></div>
          <div className="dashboard-user"><span>Signed in as administrator</span><b>{user.email}</b><small><ShieldCheck size={13}/> Trusted admin access</small></div>
        </div>

        {params.updated === "1" && <div className="dashboard-alert success"><CheckCircle2 size={15}/> Listing moderation decision saved successfully.</div>}
        {params.error && <div className="dashboard-alert"><XCircle size={15}/> {params.error === "licence-evidence" ? "This dog/cat boarding listing cannot be published as verified yet. Add the council-issued licence number, licensing council and a link to the licence evidence, then review again." : params.error === "aal2" ? "Your admin session needs multi-factor verification. Sign in again and complete the security check before reviewing listings." : params.error === "review-evidence" ? "Confirm that you reviewed the submitted evidence and add at least 10 characters of review notes." : "The action could not be completed. Please refresh and try again."}</div>}
        {error && <div className="dashboard-alert"><XCircle size={15}/> Could not load listings. Check the Supabase admin read policy.</div>}

        <section className="admin-stat-grid" aria-label="Directory overview">
          <article className="admin-stat-card"><span className="admin-stat-icon"><Building2 size={18}/></span><span className="admin-stat-label">Total listings</span><strong>{counts.all}</strong><small>All provider submissions</small></article>
          <article className="admin-stat-card"><span className="admin-stat-icon pending"><Clock3 size={18}/></span><span className="admin-stat-label">Pending</span><strong>{counts.pending}</strong><small>Awaiting first review</small></article>
          <article className="admin-stat-card"><span className="admin-stat-icon verified"><BadgeCheck size={18}/></span><span className="admin-stat-label">Verified</span><strong>{counts.verified}</strong><small>Approved profiles</small></article>
          <article className="admin-stat-card"><span className="admin-stat-icon suspended"><XCircle size={18}/></span><span className="admin-stat-label">Needs review</span><strong>{counts.needsReview}</strong><small>Further evidence needed</small></article>
        </section>

        <section className="dashboard-section admin-listings-section">
          <div className="dashboard-section-title admin-list-title"><div><span className="eyebrow">DIRECTORY MANAGEMENT</span><h2>Provider listings</h2></div><span className="dashboard-count"><TrendingUp size={15}/> {visibleListings.length} shown</span></div>
          <form className="admin-filter-bar" action="/admin" method="get">
            <label className="admin-search"><Search size={16}/><input type="search" name="q" defaultValue={params.q ?? ""} placeholder="Search business, town, county or email"/></label>
            <label className="admin-status-filter"><Filter size={15}/><select name="status" defaultValue={selectedStatus}><option value="all">All verification statuses</option><option value="pending">Pending</option><option value="verified">Verified</option><option value="needs_review">Needs review</option><option value="rejected">Rejected</option></select></label>
            <button type="submit" className="admin-filter-submit">Apply filters</button>
            {(query || selectedStatus !== "all") && <Link href="/admin" className="admin-clear-filter">Clear</Link>}
          </form>

          {visibleListings.length ? <div className="admin-review-list">{visibleListings.map((listing) => (
            <article className="admin-review-card" key={listing.id}>
              <div className="admin-review-top"><div><span className="provider-location">{listing.town}, {listing.county}{listing.postcode_area ? ` · ${listing.postcode_area}` : ""}</span><h3>{listing.business_name}</h3></div><span className={`listing-status ${listing.verification_status}`}>{listing.verification_status.replace("_", " ")}</span></div>
              <p>{listing.description || "No business description supplied."}</p>
              <div className="provider-tags">{(listing.pet_types ?? []).map((pet)=><span key={pet}>{pet}</span>)}{(listing.services ?? []).map((service)=><span key={service}>{service}</span>)}</div>
              <div className="admin-listing-details">
                <span>Submitted {new Date(listing.created_at).toLocaleDateString("en-GB")}</span>
                {listing.contact_email && <a href={`mailto:${listing.contact_email}`}>{listing.contact_email}</a>}
                {listing.website_url && <a href={listing.website_url} target="_blank" rel="noreferrer">Website <ExternalLink size={11}/></a>}
                {listing.price_from !== null && <span>From £{Number(listing.price_from).toFixed(2)} / day</span>}
                <span>Verification: {listing.verification_status}</span>
                {listing.phone && <a href={`tel:${listing.phone}`}>{listing.phone}</a>}
                {listing.full_postcode && <span>{listing.full_postcode}</span>}
                {listing.licence_number && <span>Licence: {listing.licence_number}</span>}
                {listing.licensing_council && <span>Council: {listing.licensing_council}</span>}
                {listing.licence_evidence_url && <a href={listing.licence_evidence_url} target="_blank" rel="noreferrer">Licence evidence <ExternalLink size={11}/></a>}
                {listing.verification_reviewed_at && <span>Reviewed {new Date(listing.verification_reviewed_at).toLocaleDateString("en-GB")}</span>}
                <span>{listing.latitude !== null && listing.longitude !== null ? `Map coordinates: ${listing.latitude.toFixed(5)}, ${listing.longitude.toFixed(5)}` : "No map coordinates"}</span>
                {listing.photo_url && <a href={listing.photo_url} target="_blank" rel="noreferrer">Cover photo <ExternalLink size={11}/></a>}
                {reviewPhotos.filter((photo)=>photo.listing_id===listing.id).map((photo)=><a key={photo.id} href={photo.photo_url} target="_blank" rel="noreferrer">{photo.alt_text || "Gallery photo"} <ExternalLink size={11}/></a>)}
              </div>
              {(listing.services ?? []).some((service) => ["Kennels", "Home boarding", "Cattery", "Pet hotel", "Dog boarding", "Cat boarding"].includes(service)) && <p className="dashboard-alert" role="note">Dog/cat boarding at a business premises requires the relevant local-authority animal activities licence in England. Do not select “Verify &amp; publish” until the licence number, issuing council and evidence have been checked against this premises and service.</p>}
              <form action={reviewProviderListing} className="admin-verification-form">
                <input type="hidden" name="listing_id" value={listing.id}/>
                <label>Review decision<select name="decision" defaultValue="needs_review"><option value="needs_review">Needs review</option><option value="verify">Verify & publish</option><option value="reject">Reject</option><option value="suspend">Suspend</option></select></label>
                <label>Review notes<textarea name="verification_notes" rows={2} required minLength={10} maxLength={3000} placeholder="Record what was checked, evidence reference and any conditions."/></label>
                <label className="admin-confirm-review"><input type="checkbox" name="review_confirmed" required/> I have reviewed the submitted business and licence evidence.</label>
                <div className="admin-review-actions"><button type="submit" className="admin-approve"><ShieldCheck size={15}/> Save review decision</button></div>
              </form>
            </article>
          ))}</div> : <div className="dashboard-empty"><div><ShieldCheck size={25}/></div><h3>{listings.length ? "No matching listings" : "No provider submissions yet"}</h3><p>{listings.length ? "Try another search term or clear the selected filters." : "New business submissions will appear here for moderation."}</p></div>}
        </section>
        <section className="dashboard-section admin-listings-section">
          <div className="dashboard-section-title admin-list-title"><div><span className="eyebrow">OWNERSHIP REQUESTS</span><h2>Business claim requests</h2></div><span className="dashboard-count">{claims.filter((claim)=>claim.status==="pending"||claim.status==="needs_review").length} awaiting review</span></div>
          {claims.length ? <div className="admin-review-list">{claims.map((claim)=><article className="admin-review-card" key={claim.id}>
            <div className="admin-review-top"><div><span className="provider-location">{claim.provider_listings?.town}, {claim.provider_listings?.county}</span><h3>{claim.provider_listings?.business_name ?? "Business listing"}</h3></div><span className="listing-status draft">{claim.status}</span></div>
            <div className="admin-listing-details"><span>{claim.claimant_name}</span><a href={`mailto:${claim.claimant_email}`}>{claim.claimant_email}</a><span>{claim.claimant_role}</span><span>{new Date(claim.created_at).toLocaleDateString("en-GB")}</span>{claim.evidence_url && <a href={claim.evidence_url} target="_blank" rel="noreferrer">Claim evidence <ExternalLink size={11}/></a>}</div>
            <p>{claim.message || "No additional message supplied."}</p>
            <form action={reviewProviderClaimRequest} className="admin-verification-form"><input type="hidden" name="claim_id" value={claim.id}/>
              <label>Claim decision<select name="decision" defaultValue="needs_review"><option value="needs_review">Needs review</option><option value="approved">Approve & transfer ownership</option><option value="rejected">Reject claim</option></select></label>
              <label>Review notes<textarea name="review_notes" rows={2} minLength={5} required placeholder="Record how the claimant's authority was checked."/></label>
              <button type="submit" className="admin-approve">Save claim decision</button>
            </form>
          </article>)}</div> : <div className="dashboard-empty"><h3>No claim requests yet</h3><p>Business ownership claims will appear here for review.</p></div>}
        </section>
        <p className="dashboard-footnote">Admin access is restricted to trusted Supabase app_metadata roles. Only published and verified listings are displayed in the public directory. Review business details before publishing.</p>
      </div>
    </main>
  );
}
