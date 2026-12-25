import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { ArrowLeft, PawPrint, ShieldCheck } from "lucide-react";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { signOutProvider, updateProviderListing } from "@/app/actions";
import { PhotoUploader } from "@/app/components/photo-uploader";

export const metadata = { title: "Edit business listing | PawStay", robots: { index: false, follow: false } };

type Listing = {
  id: string; business_name: string; town: string; county: string; postcode_area: string;
  description: string; pet_types: string[]; services: string[]; amenities: string[]; price_from: number | null; latitude:number|null; longitude:number|null; photo_url:string|null; public_address:string|null; full_postcode:string|null; phone:string|null; contact_email:string|null; website_url:string|null; licence_number:string|null; licensing_council:string|null; licence_evidence_url:string|null; social_links:Record<string,string>|null;
};

export default async function EditListingPage({ params, searchParams }: {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ error?: string }>;
}) {
  const [{ id }, query] = await Promise.all([params, searchParams]);
  const supabase = await createSupabaseServerClient();
  if (!supabase) redirect("/auth");
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) redirect("/auth");

  const { data } = await supabase.from("provider_listings")
    .select("id,business_name,town,county,postcode_area,description,pet_types,services,amenities,price_from,latitude,longitude,photo_url,public_address,full_postcode,phone,contact_email,website_url,licence_number,licensing_council,licence_evidence_url,social_links,status,is_verified,verification_status")
    .eq("id", id).eq("owner_id", user.id).maybeSingle();
  if (!data || !((data.status === "draft" && !data.is_verified) || (data.status === "published" && data.is_verified && data.verification_status === "verified"))) notFound();
  const listing = data as Listing;
  const { data: hasPaidWebsite } = await supabase.rpc("listing_has_active_paid_plan", { p_listing_id: id });
  const { data: galleryPhotos } = await supabase.from("provider_listing_photos").select("photo_url").eq("listing_id", id).order("sort_order");

  return (
    <main className="dashboard-page">
      <header className="directory-header">
        <Link className="brand" href="/"><span className="brand-mark"><PawPrint size={19}/></span><span>pawstay<span className="brand-period">.</span></span></Link>
        <div className="admin-header-actions"><Link href="/dashboard" className="back-home"><ArrowLeft size={14}/> Dashboard</Link><form action={signOutProvider}><button className="dashboard-signout">Sign out</button></form></div>
      </header>
      <div className="dashboard-wrap edit-listing-wrap">
        <div className="dashboard-heading"><div><span className="eyebrow">OWNER WORKSPACE</span><h1>Edit your <em>listing.</em></h1><p>Update your business information. Any changes to a published listing return it to draft and require a fresh PawStay review.</p></div></div>
        {query.error && <div className="dashboard-alert">{query.error === "required" ? "Complete all required fields and select at least one pet type and service." : query.error === "price" ? "Enter a valid starting price." : query.error === "coordinates" ? "Enter both valid England coordinates, or leave both blank." : query.error === "photo" || query.error === "url" ? "Enter valid http or https URLs." : query.error === "email" ? "Enter a valid contact email." : query.error === "paid-plan" ? "An active paid plan is required to add an official website link. View plans in Billing." : "This draft could not be updated. Please try again."}</div>}
        <section className="dashboard-section">
          <form action={updateProviderListing} className="listing-form">
            <input type="hidden" name="listing_id" value={listing.id}/>
            <label>Business name *<input name="business_name" required minLength={2} maxLength={120} defaultValue={listing.business_name}/></label>
            <div className="listing-form-row"><label>Town or city *<input name="town" required maxLength={100} defaultValue={listing.town}/></label><label>County *<input name="county" required maxLength={100} defaultValue={listing.county}/></label><label>Postcode area<input name="postcode_area" maxLength={8} defaultValue={listing.postcode_area ?? ""}/></label></div>
            <label>Business description<textarea name="description" rows={5} maxLength={5000} defaultValue={listing.description ?? ""}/></label>
            <label>Full business address<input name="public_address" maxLength={250} defaultValue={listing.public_address ?? ""}/></label>
            <div className="listing-form-row"><label>Full postcode<input name="full_postcode" maxLength={10} defaultValue={listing.full_postcode ?? ""}/></label><label>Business phone<input name="phone" type="tel" maxLength={40} defaultValue={listing.phone ?? ""}/></label><label>Contact email<input name="contact_email" type="email" maxLength={254} defaultValue={listing.contact_email ?? ""}/></label></div>
            <div className="listing-form-row">{hasPaidWebsite ? <label>Official Website URL<input name="website_url" type="url" placeholder="https://example.co.uk" defaultValue={listing.website_url ?? ""}/></label> : <p className="billing-footnote">Official website links are a paid-plan benefit. <Link href="/dashboard/billing">View plans & billing</Link>.</p>}<label>Facebook URL<input name="facebook_url" type="url" defaultValue={listing.social_links?.Facebook ?? ""}/></label><label>Instagram URL<input name="instagram_url" type="url" defaultValue={listing.social_links?.Instagram ?? ""}/></label></div>
            <div className="listing-form-row"><label>Licence number (if applicable)<input name="licence_number" maxLength={100} defaultValue={listing.licence_number ?? ""}/></label><label>Licensing council<input name="licensing_council" maxLength={160} defaultValue={listing.licensing_council ?? ""}/></label></div>
            <label>Licence evidence link (if applicable)<input name="licence_evidence_url" type="url" defaultValue={listing.licence_evidence_url ?? ""}/></label>

            <div className="listing-form-row"><label>Latitude (optional)<input name="latitude" type="number" min="49.8" max="55.9" step="any" defaultValue={listing.latitude ?? ""}/></label><label>Longitude (optional)<input name="longitude" type="number" min="-6.5" max="2.1" step="any" defaultValue={listing.longitude ?? ""}/></label></div>
            <PhotoUploader userId={user.id} coverUrl={listing.photo_url} galleryUrls={(galleryPhotos ?? []).map((photo) => photo.photo_url)} />
            <fieldset><legend>Pets accepted *</legend><div className="listing-checks">{["Dogs","Cats","Other pets"].map((item)=><label key={item}><input type="checkbox" name="pet_types" value={item} defaultChecked={(listing.pet_types ?? []).includes(item)}/> {item}</label>)}</div></fieldset>
            <fieldset><legend>Boarding services *</legend><div className="listing-checks">{["Kennels","Home boarding","Cattery","Small pet boarding","Pet hotel","Dog boarding","Cat boarding"].map((item)=><label key={item}><input type="checkbox" name="services" value={item} defaultChecked={(listing.services ?? []).includes(item)}/> {item}</label>)}</div></fieldset>
            <div className="listing-form-row"><label>Facilities / amenities<input name="amenities" defaultValue={(listing.amenities ?? []).join(", ")}/></label><label>Starting price per night (£)<input name="price_from" type="number" min="0" max="100000" step="0.01" defaultValue={listing.price_from ?? ""}/></label></div>
            <div className="listing-form-foot"><p><ShieldCheck size={15}/> Saving changes will temporarily remove a published listing from public search until PawStay completes a new review.</p><button type="submit">Save changes & submit for review <ShieldCheck size={15}/></button></div>
          </form>
        </section>
      </div>
    </main>
  );
}
