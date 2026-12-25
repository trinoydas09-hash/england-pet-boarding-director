import Link from "next/link";
import { redirect } from "next/navigation";
import { ArrowUpRight, ClipboardList, PlusCircle, ShieldCheck, PawPrint, LogOut, Clock3, BadgeCheck, XCircle, Edit3, CreditCard } from "lucide-react";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { createProviderListing, signOutProvider } from "@/app/actions";
import { PhotoUploader } from "@/app/components/photo-uploader";

export const metadata = { title: "Provider dashboard | PawStay", robots: { index: false, follow: false } };

type Enquiry = { id: string; listing_id: string; sender_name: string; sender_email: string; sender_phone: string | null; message: string; status: string; created_at: string; provider_listings: { business_name: string } | null };
type Listing = {
  id: string; business_name: string; town: string; county: string;
  status: "draft" | "published" | "suspended"; is_verified: boolean;
  created_at: string; slug: string; verification_status: string;
};

export default async function DashboardPage({
  searchParams
}: { searchParams: Promise<{ submitted?: string; updated?: string; error?: string; claim?: string }> }) {
  const params = await searchParams;
  const supabase = await createSupabaseServerClient();
  if (!supabase) redirect("/auth");
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) redirect("/auth");

  const { data, error } = await supabase.from("provider_listings")
    .select("id,business_name,town,county,status,is_verified,created_at,slug,verification_status")
    .eq("owner_id", user.id).order("created_at", { ascending: false });
  const listings = (data ?? []) as Listing[];
  const { data: enquiryData } = await supabase.from("provider_enquiries").select("id,listing_id,sender_name,sender_email,sender_phone,message,status,created_at,provider_listings(business_name)").order("created_at", { ascending: false });
  const enquiries = (enquiryData ?? []) as unknown as Enquiry[];
  const counts = {
    total: listings.length,
    review: listings.filter((item) => item.status === "draft").length,
    published: listings.filter((item) => item.status === "published" && item.is_verified && item.verification_status === "verified").length,
    suspended: listings.filter((item) => item.status === "suspended").length
  };

  return (
    <main className="dashboard-page owner-dashboard">
      <header className="directory-header">
        <Link className="brand" href="/"><span className="brand-mark"><PawPrint size={19}/></span><span>pawstay<span className="brand-period">.</span></span></Link>
        <form action={signOutProvider}><button className="dashboard-signout"><LogOut size={15}/> Sign out</button></form>
      </header>
      <div className="dashboard-wrap owner-wrap">
        <div className="dashboard-heading">
          <div><span className="eyebrow">PROVIDER WORKSPACE</span><h1>Your business,<br/><em>beautifully presented.</em></h1><p>Track your listings, update draft details and see your directory status.</p></div>
          <div className="dashboard-user"><span>Signed in as</span><b>{user.email}</b><small><ShieldCheck size={13}/> Owner account</small></div>
        </div>
        <div className="owner-quick-links"><Link href="/dashboard/billing"><CreditCard size={15}/> Plans & billing <ArrowUpRight size={14}/></Link></div>
        {params.submitted === "1" && <div className="dashboard-alert success">Your listing has been submitted as a draft. It will not appear publicly until PawStay reviews and approves it.</div>}
        {params.updated === "1" && <div className="dashboard-alert success">Your draft listing has been updated.</div>}
        {params.claim === "submitted" && <div className="dashboard-alert success">Your business claim request has been submitted for admin review.</div>}
        {params.error && <div className="dashboard-alert">{params.error === "required" ? "Please complete all required fields and choose at least one pet type and service." : params.error === "price" ? "Enter a valid non-negative price." : params.error === "coordinates" ? "Enter both valid England coordinates, or leave both blank." : params.error === "photo" || params.error === "url" ? "Enter valid http or https URLs." : params.error === "email" ? "Enter a valid contact email." : params.error === "not-editable" ? "Only your unverified draft listings can be edited." : "We could not complete that action. Please check the details and try again."}</div>}
        {error && <div className="dashboard-alert">We could not load your listings. Please refresh the page.</div>}

        <section className="owner-stat-grid" aria-label="Your listing summary">
          <article className="owner-stat-card"><span><ClipboardList size={17}/></span><small>Total listings</small><strong>{counts.total}</strong></article>
          <article className="owner-stat-card"><span className="review"><Clock3 size={17}/></span><small>Awaiting review</small><strong>{counts.review}</strong></article>
          <article className="owner-stat-card"><span className="live"><BadgeCheck size={17}/></span><small>Published & verified</small><strong>{counts.published}</strong></article>
          <article className="owner-stat-card"><span className="paused"><XCircle size={17}/></span><small>Suspended</small><strong>{counts.suspended}</strong></article>
        </section>

        <section className="dashboard-section">
          <div className="dashboard-section-title"><div><span className="eyebrow">YOUR LISTINGS</span><h2>{listings.length} {listings.length === 1 ? "listing" : "listings"}</h2></div><span className="dashboard-count"><ClipboardList size={15}/> Private workspace</span></div>
          {listings.length ? <div className="dashboard-list">{listings.map((listing)=>(
            <article className="dashboard-listing owner-listing" key={listing.id}>
              <div className="dashboard-listing-icon"><PawPrint size={22}/></div>
              <div className="dashboard-listing-copy"><h3>{listing.business_name}</h3><p>{listing.town}, {listing.county}</p><small>Submitted {new Date(listing.created_at).toLocaleDateString("en-GB")}</small></div>
              <span className={`listing-status ${listing.status}`}>{listing.verification_status === "verified" && listing.status === "published" ? "Verified & published" : listing.verification_status === "rejected" ? "Rejected" : listing.verification_status === "needs_review" ? "Needs review" : "Pending verification"}</span>
              <Link href={`/dashboard/listings/${listing.id}/website`} className="listing-view">Manage website <ArrowUpRight size={14}/></Link>
              {listing.status === "draft" && !listing.is_verified && <Link href={`/dashboard/listings/${listing.id}/edit`} className="listing-view"><Edit3 size={13}/> Edit draft</Link>}
              {listing.status === "published" && listing.is_verified && <><Link href={`/providers/${listing.slug}`} className="listing-view">View listing <ArrowUpRight size={14}/></Link><Link href={`/dashboard/listings/${listing.id}/edit`} className="listing-view"><Edit3 size={13}/> Edit listing</Link></>}
              {listing.status === "suspended" && <span className="owner-listing-note">Contact PawStay support for review.</span>}
            </article>
          ))}</div> : <div className="dashboard-empty"><div><PlusCircle size={25}/></div><h3>Your first listing starts here</h3><p>Add your business details below. Your submission stays private until it has been reviewed.</p></div>}
        </section>
        <section className="dashboard-section">
          <div className="dashboard-section-title"><div><span className="eyebrow">CUSTOMER MESSAGES</span><h2>{enquiries.length} enquiries</h2></div><span className="dashboard-count">Private to your account</span></div>
          {enquiries.length ? <div className="dashboard-list">{enquiries.map((enquiry)=><article className="dashboard-listing owner-listing" key={enquiry.id}>
            <div className="dashboard-listing-copy"><h3>{enquiry.sender_name} · {enquiry.provider_listings?.business_name ?? "Your listing"}</h3><p><a href={`mailto:${enquiry.sender_email}`}>{enquiry.sender_email}</a>{enquiry.sender_phone ? ` · ${enquiry.sender_phone}` : ""}</p><small>{new Date(enquiry.created_at).toLocaleString("en-GB")} · {enquiry.status}</small><p>{enquiry.message}</p></div>
          </article>)}</div> : <div className="dashboard-empty"><h3>No enquiries yet</h3><p>Messages from pet owners will appear here when a verified profile receives an enquiry.</p></div>}
        </section>
        <section className="dashboard-section create-listing-section">
          <div className="dashboard-section-title"><div><span className="eyebrow">ADD A BUSINESS</span><h2>Submit a new listing</h2></div><span className="dashboard-count"><ShieldCheck size={15}/> Review required</span></div>
          <form action={createProviderListing} className="listing-form">
            <label>Business name *<input name="business_name" required minLength={2} maxLength={120} placeholder="e.g. Greenfield Pet Boarding"/></label>
            <div className="listing-form-row"><label>Town or city *<input name="town" required maxLength={100} placeholder="e.g. Bristol"/></label><label>County *<input name="county" required maxLength={100} placeholder="e.g. Somerset"/></label><label>Postcode area<input name="postcode_area" maxLength={8} placeholder="e.g. BS"/></label></div>
            <label>Business description<textarea name="description" rows={4} maxLength={5000} placeholder="Tell pet owners about your boarding service, facilities and approach to care."/></label>
            <label>Full business address<input name="public_address" maxLength={250} placeholder="Street address (public listing)"/></label>
            <div className="listing-form-row"><label>Full postcode<input name="full_postcode" maxLength={10} placeholder="e.g. BS1 1AA"/></label><label>Business phone<input name="phone" type="tel" maxLength={40}/></label><label>Contact email<input name="contact_email" type="email" maxLength={254}/></label></div>
            <div className="listing-form-row"><label>Facebook URL<input name="facebook_url" type="url" placeholder="https://…"/></label><label>Instagram URL<input name="instagram_url" type="url" placeholder="https://…"/></label></div>
            <p className="billing-footnote">Official website links are available after your listing has an active paid plan. <Link href="/dashboard/billing">View plans</Link>.</p>
            <div className="listing-form-row"><label>Licence number (if applicable)<input name="licence_number" maxLength={100}/></label><label>Licensing council<input name="licensing_council" maxLength={160} placeholder="Local authority"/></label></div>
            <label>Licence evidence link (if applicable)<input name="licence_evidence_url" type="url" placeholder="Link to council licence or supporting evidence"/></label>

            <div className="listing-form-row"><label>Latitude (optional)<input name="latitude" type="number" min="49.8" max="55.9" step="any" placeholder="e.g. 51.4545"/></label><label>Longitude (optional)<input name="longitude" type="number" min="-6.5" max="2.1" step="any" placeholder="e.g. -2.5879"/></label></div>
            <PhotoUploader userId={user.id} />
            <p className="dashboard-footnote">Map coordinates must be the real business location in England. Listings without both coordinates stay off the map. PawStay reviews location accuracy before publishing.</p>
            <fieldset><legend>Pets accepted *</legend><div className="listing-checks">{["Dogs","Cats","Other pets"].map((item)=><label key={item}><input type="checkbox" name="pet_types" value={item}/> {item}</label>)}</div></fieldset>
            <fieldset><legend>Boarding services *</legend><div className="listing-checks">{["Kennels","Home boarding","Cattery","Small pet boarding","Pet hotel","Dog boarding","Cat boarding"].map((item)=><label key={item}><input type="checkbox" name="services" value={item}/> {item}</label>)}</div></fieldset>
            <div className="listing-form-row"><label>Facilities / amenities<input name="amenities" placeholder="e.g. Secure garden, daily updates"/></label><label>Starting price per night (£)<input name="price_from" type="number" min="0" max="100000" step="0.01" placeholder="e.g. 25"/></label></div>
            <div className="listing-form-foot"><p><ShieldCheck size={15}/> New submissions are private drafts. PawStay admin approval is required before publication.</p><button type="submit">Submit for review <ArrowUpRight size={16}/></button></div>
          </form>
        </section>
        <p className="dashboard-footnote">Only submit accurate information for a business you are authorised to represent. Published listing details may be visible to the public. PawStay does not independently certify animal-care credentials through this form.</p>
      </div>
    </main>
  );
}
