import Link from "next/link";
import { redirect } from "next/navigation";
import { ArrowLeft, CheckCircle2, ShieldCheck, PawPrint } from "lucide-react";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { reviewProviderListing, signOutProvider } from "@/app/actions";

export const metadata = { title: "Admin moderation | PawStay", robots: { index: false, follow: false } };

type Listing = {
  id: string;
  business_name: string;
  town: string;
  county: string;
  description: string;
  pet_types: string[];
  services: string[];
  status: "draft" | "published" | "suspended";
  is_verified: boolean;
  created_at: string;
  contact_email: string | null;
};

export default async function AdminPage({
  searchParams
}: { searchParams: Promise<{ updated?: string; error?: string }> }) {
  const params = await searchParams;
  const supabase = await createSupabaseServerClient();
  if (!supabase) redirect("/auth");
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) redirect("/auth");
  if (user.app_metadata?.role !== "admin") redirect("/");

  const { data, error } = await supabase.from("provider_listings")
    .select("id,business_name,town,county,description,pet_types,services,status,is_verified,created_at,contact_email")
    .order("created_at", { ascending: false });
  const listings = (data ?? []) as Listing[];

  return (
    <main className="dashboard-page">
      <header className="directory-header">
        <Link className="brand" href="/"><span className="brand-mark"><PawPrint size={19}/></span><span>pawstay<span className="brand-period">.</span></span></Link>
        <div className="admin-header-actions"><Link href="/dashboard" className="back-home"><ArrowLeft size={14}/> Owner dashboard</Link><form action={signOutProvider}><button className="dashboard-signout">Sign out</button></form></div>
      </header>
      <div className="dashboard-wrap">
        <div className="dashboard-heading">
          <div><span className="eyebrow">PAWSTAY ADMINISTRATION</span><h1>Provider review<br/><em>workspace.</em></h1><p>Review business submissions before they become visible in the public directory.</p></div>
          <div className="dashboard-user"><span>Administrator</span><b>{user.email}</b></div>
        </div>
        {params.updated === "1" && <div className="dashboard-alert success">The listing moderation decision has been saved.</div>}
        {params.error && <div className="dashboard-alert">The moderation action could not be completed. Please refresh and try again.</div>}
        {error && <div className="dashboard-alert">Could not load submissions. Check the Supabase admin read policy.</div>}
        <section className="dashboard-section">
          <div className="dashboard-section-title"><div><span className="eyebrow">SUBMISSIONS</span><h2>{listings.length} business {listings.length === 1 ? "listing" : "listings"}</h2></div><span className="dashboard-count"><ShieldCheck size={15}/> Admin only</span></div>
          {listings.length ? <div className="admin-review-list">{listings.map((listing)=>(
            <article className="admin-review-card" key={listing.id}>
              <div className="admin-review-top"><div><span className="provider-location">{listing.town}, {listing.county}</span><h3>{listing.business_name}</h3></div><span className={`listing-status ${listing.status}`}>{listing.status === "draft" ? "Awaiting review" : listing.status}</span></div>
              <p>{listing.description || "No description supplied."}</p>
              <div className="provider-tags">{(listing.pet_types ?? []).map((pet)=><span key={pet}>{pet}</span>)}{(listing.services ?? []).map((service)=><span key={service}>{service}</span>)}</div>
              <div className="admin-review-meta"><span>Submitted {new Date(listing.created_at).toLocaleDateString("en-GB")}</span>{listing.contact_email && <span>{listing.contact_email}</span>}</div>
              <div className="admin-review-actions">
                <form action={reviewProviderListing}><input type="hidden" name="listing_id" value={listing.id}/><input type="hidden" name="decision" value="publish"/><button type="submit" className="admin-approve"><CheckCircle2 size={15}/> Verify & publish</button></form>
                <form action={reviewProviderListing}><input type="hidden" name="listing_id" value={listing.id}/><input type="hidden" name="decision" value="suspend"/><button type="submit" className="admin-suspend">Suspend listing</button></form>
              </div>
            </article>
          ))}</div> : <div className="dashboard-empty"><div><ShieldCheck size={25}/></div><h3>No provider submissions yet</h3><p>New business submissions will appear here for moderation.</p></div>}
        </section>
        <p className="dashboard-footnote">Only administrators with the trusted app_metadata role can access this page. Publishing marks the listing as verified and visible to the public.</p>
      </div>
    </main>
  );
}
