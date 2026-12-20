import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { ArrowLeft, ExternalLink, Globe, PawPrint, ShieldCheck } from "lucide-react";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { signOutProvider, updateProviderWebsite } from "@/app/actions";

export const metadata = { title: "Manage official website | PawStay", robots: { index: false, follow: false } };

export default async function ManageListingWebsitePage({ params, searchParams }: {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ error?: string; updated?: string }>;
}) {
  const [{ id }, query] = await Promise.all([params, searchParams]);
  const supabase = await createSupabaseServerClient();
  if (!supabase) redirect("/auth");
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) redirect("/auth");

  const { data: listing } = await supabase.from("provider_listings")
    .select("id,business_name,website_url,slug,status")
    .eq("id", id).eq("owner_id", user.id).maybeSingle();
  if (!listing) notFound();

  const { data: hasPaidWebsite } = await supabase.rpc("listing_has_active_paid_plan", { p_listing_id: id });

  return (
    <main className="dashboard-page">
      <header className="directory-header">
        <Link className="brand" href="/"><span className="brand-mark"><PawPrint size={19}/></span><span>pawstay<span className="brand-period">.</span></span></Link>
        <div className="admin-header-actions"><Link href="/dashboard" className="back-home"><ArrowLeft size={14}/> Dashboard</Link><form action={signOutProvider}><button className="dashboard-signout">Sign out</button></form></div>
      </header>
      <div className="dashboard-wrap edit-listing-wrap">
        <div className="dashboard-heading"><div><span className="eyebrow">PAID PLAN BENEFIT</span><h1>Official <em>website.</em></h1><p>Manage the website link displayed on your PawStay business profile for {listing.business_name}.</p></div></div>
        {query.updated === "1" && <div className="dashboard-alert success">Your official website link has been updated.</div>}
        {query.error && <div className="dashboard-alert">{query.error === "paid-plan" ? "An active paid plan is required to display an official website." : query.error === "url" ? "Enter a valid http or https website URL." : "We could not save your website link. Please try again."}</div>}
        <section className="dashboard-section">
          {hasPaidWebsite ? (
            <form action={updateProviderWebsite} className="listing-form">
              <input type="hidden" name="listing_id" value={listing.id}/>
              <label>Official Website URL<input name="website_url" type="url" placeholder="https://example.co.uk" defaultValue={listing.website_url ?? ""}/></label>
              <p className="billing-footnote">Your website link will appear on your public profile while your paid subscription is active. Leave the field blank to remove it.</p>
              <div className="listing-form-foot"><p><ShieldCheck size={15}/> Only your own business website should be added.</p><button type="submit">Save website link <ExternalLink size={15}/></button></div>
            </form>
          ) : (
            <div className="dashboard-empty">
              <div><Globe size={25}/></div><h3>Upgrade to add your website</h3>
              <p>Official website links are available to businesses with an active Featured, Premium or Sponsored plan.</p>
              <Link className="listing-view" href="/dashboard/billing">View plans & billing <ExternalLink size={14}/></Link>
            </div>
          )}
        </section>
      </div>
    </main>
  );
}
