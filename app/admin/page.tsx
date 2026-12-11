import Link from "next/link";
import { redirect } from "next/navigation";
import { ArrowLeft, BadgeCheck, Building2, CheckCircle2, Clock3, ExternalLink, Filter, PawPrint, Search, ShieldCheck, TrendingUp, XCircle } from "lucide-react";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { reviewProviderListing, signOutProvider } from "@/app/actions";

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
  price_from: number | null;\n  latitude: number | null;\n  longitude: number | null;\n  photo_url: string | null;
};

type AdminParams = { q?: string; status?: string; updated?: string; error?: string };

export default async function AdminPage({ searchParams }: { searchParams: Promise<AdminParams> }) {
  const params = await searchParams;
  const supabase = await createSupabaseServerClient();
  if (!supabase) redirect("/auth");
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) redirect("/auth");
  if (user.app_metadata?.role !== "admin") redirect("/");

  const { data, error } = await supabase.from("provider_listings")
    .select("id,business_name,town,county,postcode_area,description,pet_types,services,status,is_verified,created_at,contact_email,website_url,price_from,latitude,longitude,photo_url")
    .order("created_at", { ascending: false });
  const listings = (data ?? []) as Listing[];
  const counts = {
    all: listings.length,
    pending: listings.filter((item) => item.status === "draft").length,
    published: listings.filter((item) => item.status === "published" && item.is_verified).length,
    suspended: listings.filter((item) => item.status === "suspended").length
  };
  const query = (params.q ?? "").trim().toLowerCase();
  const selectedStatus = ["all", "draft", "published", "suspended"].includes(params.status ?? "") ? params.status ?? "all" : "all";
  const visibleListings = listings.filter((item) => {
    const matchesStatus = selectedStatus === "all" || item.status === selectedStatus;
    const searchable = [item.business_name, item.town, item.county, item.postcode_area, item.contact_email ?? ""].join(" ").toLowerCase();
    return matchesStatus && (!query || searchable.includes(query));
  });

  return (
    <main className="dashboard-page admin-page">
      <header className="directory-header">
        <Link className="brand" href="/"><span className="brand-mark"><PawPrint size={19}/></span><span>pawstay<span className="brand-period">.</span></span></Link>
        <div className="admin-header-actions"><Link href="/dashboard" className="back-home"><ArrowLeft size={14}/> Owner dashboard</Link><form action={signOutProvider}><button className="dashboard-signout">Sign out</button></form></div>
      </header>

      <div className="dashboard-wrap admin-wrap">
        <div className="dashboard-heading admin-heading">
          <div><span className="eyebrow">PAWSTAY CONTROL CENTRE</span><h1>Admin <em>dashboard.</em></h1><p>Manage provider listings, review submissions and protect directory quality across England.</p></div>
          <div className="dashboard-user"><span>Signed in as administrator</span><b>{user.email}</b><small><ShieldCheck size={13}/> Trusted admin access</small></div>
        </div>

        {params.updated === "1" && <div className="dashboard-alert success"><CheckCircle2 size={15}/> Listing moderation decision saved successfully.</div>}
        {params.error && <div className="dashboard-alert"><XCircle size={15}/> The action could not be completed. Please refresh and try again.</div>}
        {error && <div className="dashboard-alert"><XCircle size={15}/> Could not load listings. Check the Supabase admin read policy.</div>}

        <section className="admin-stat-grid" aria-label="Directory overview">
          <article className="admin-stat-card"><span className="admin-stat-icon"><Building2 size={18}/></span><span className="admin-stat-label">Total listings</span><strong>{counts.all}</strong><small>All provider submissions</small></article>
          <article className="admin-stat-card"><span className="admin-stat-icon pending"><Clock3 size={18}/></span><span className="admin-stat-label">Awaiting review</span><strong>{counts.pending}</strong><small>Draft submissions</small></article>
          <article className="admin-stat-card"><span className="admin-stat-icon verified"><BadgeCheck size={18}/></span><span className="admin-stat-label">Published & verified</span><strong>{counts.published}</strong><small>Visible in public search</small></article>
          <article className="admin-stat-card"><span className="admin-stat-icon suspended"><XCircle size={18}/></span><span className="admin-stat-label">Suspended</span><strong>{counts.suspended}</strong><small>Not visible to visitors</small></article>
        </section>

        <section className="dashboard-section admin-listings-section">
          <div className="dashboard-section-title admin-list-title"><div><span className="eyebrow">DIRECTORY MANAGEMENT</span><h2>Provider listings</h2></div><span className="dashboard-count"><TrendingUp size={15}/> {visibleListings.length} shown</span></div>
          <form className="admin-filter-bar" action="/admin" method="get">
            <label className="admin-search"><Search size={16}/><input type="search" name="q" defaultValue={params.q ?? ""} placeholder="Search business, town, county or email"/></label>
            <label className="admin-status-filter"><Filter size={15}/><select name="status" defaultValue={selectedStatus}><option value="all">All statuses</option><option value="draft">Awaiting review</option><option value="published">Published</option><option value="suspended">Suspended</option></select></label>
            <button type="submit" className="admin-filter-submit">Apply filters</button>
            {(query || selectedStatus !== "all") && <Link href="/admin" className="admin-clear-filter">Clear</Link>}
          </form>

          {visibleListings.length ? <div className="admin-review-list">{visibleListings.map((listing) => (
            <article className="admin-review-card" key={listing.id}>
              <div className="admin-review-top"><div><span className="provider-location">{listing.town}, {listing.county}{listing.postcode_area ? ` · ${listing.postcode_area}` : ""}</span><h3>{listing.business_name}</h3></div><span className={`listing-status ${listing.status}`}>{listing.status === "draft" ? "Awaiting review" : listing.status === "published" ? "Published" : "Suspended"}</span></div>
              <p>{listing.description || "No business description supplied."}</p>
              <div className="provider-tags">{(listing.pet_types ?? []).map((pet)=><span key={pet}>{pet}</span>)}{(listing.services ?? []).map((service)=><span key={service}>{service}</span>)}</div>
              <div className="admin-listing-details">
                <span>Submitted {new Date(listing.created_at).toLocaleDateString("en-GB")}</span>
                {listing.contact_email && <a href={`mailto:${listing.contact_email}`}>{listing.contact_email}</a>}
                {listing.website_url && <a href={listing.website_url} target="_blank" rel="noreferrer">Website <ExternalLink size={11}/></a>}
                {listing.price_from !== null && <span>From £{Number(listing.price_from).toFixed(2)} / day</span>}
                <span>{listing.is_verified ? "Verified" : "Not verified"}</span>\n                <span>{listing.latitude !== null && listing.longitude !== null ? `Map coordinates: ${listing.latitude.toFixed(5)}, ${listing.longitude.toFixed(5)}` : "No map coordinates"}</span>\n                {listing.photo_url && <a href={listing.photo_url} target="_blank" rel="noreferrer">Business photo <ExternalLink size={11}/></a>}
              </div>
              <div className="admin-review-actions">
                {listing.status !== "published" && <form action={reviewProviderListing}><input type="hidden" name="listing_id" value={listing.id}/><input type="hidden" name="decision" value="publish"/><button type="submit" className="admin-approve"><CheckCircle2 size={15}/> Verify & publish</button></form>}
                {listing.status !== "suspended" && <form action={reviewProviderListing}><input type="hidden" name="listing_id" value={listing.id}/><input type="hidden" name="decision" value="suspend"/><button type="submit" className="admin-suspend"><XCircle size={14}/> Suspend listing</button></form>}
              </div>
            </article>
          ))}</div> : <div className="dashboard-empty"><div><ShieldCheck size={25}/></div><h3>{listings.length ? "No matching listings" : "No provider submissions yet"}</h3><p>{listings.length ? "Try another search term or clear the selected filters." : "New business submissions will appear here for moderation."}</p></div>}
        </section>
        <p className="dashboard-footnote">Admin access is restricted to trusted Supabase app_metadata roles. Only published and verified listings are displayed in the public directory. Review business details before publishing.</p>
      </div>
    </main>
  );
}
