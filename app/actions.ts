"use server";

import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { createSupabaseServerClient } from "@/lib/supabase/server";

function clean(value: FormDataEntryValue | null) {
  return typeof value === "string" ? value.trim() : "";
}

function slugify(value: string) {
  return value.toLowerCase().normalize("NFKD").replace(/[\u0300-\u036f]/g, "")
    .replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "").slice(0, 70);
}

export async function createProviderListing(formData: FormData) {
  const supabase = await createSupabaseServerClient();
  if (!supabase) redirect("/auth?message=configuration");
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) redirect("/auth");

  const businessName = clean(formData.get("business_name"));
  const town = clean(formData.get("town"));
  const county = clean(formData.get("county"));
  const description = clean(formData.get("description"));
  const postcodeArea = clean(formData.get("postcode_area")).toUpperCase();
  const latitudeRaw = clean(formData.get("latitude"));
  const longitudeRaw = clean(formData.get("longitude"));
  const photoUrl = clean(formData.get("photo_url"));
  const galleryUrls = clean(formData.get("gallery_photo_urls")).split(/[\r\n,]+/).map((value) => value.trim()).filter(Boolean).slice(0, 8);
  const address = clean(formData.get("public_address"));
  const phone = clean(formData.get("phone"));
  const fullPostcode = clean(formData.get("full_postcode")).toUpperCase();
  const websiteUrl = clean(formData.get("website_url"));
  const contactEmail = clean(formData.get("contact_email")).toLowerCase();
  const licenceNumber = clean(formData.get("licence_number"));
  const licensingCouncil = clean(formData.get("licensing_council"));
  const licenceEvidenceUrl = clean(formData.get("licence_evidence_url"));
  const facebookUrl = clean(formData.get("facebook_url"));
  const instagramUrl = clean(formData.get("instagram_url"));
  const latitude = latitudeRaw ? Number(latitudeRaw) : null;
  const longitude = longitudeRaw ? Number(longitudeRaw) : null;
  const petTypes = formData.getAll("pet_types").filter((value): value is string =>
    typeof value === "string" && ["Dogs", "Cats", "Other pets"].includes(value)
  );
  const services = formData.getAll("services").filter((value): value is string =>
    typeof value === "string" && ["Kennels", "Home boarding", "Cattery", "Small pet boarding", "Pet hotel", "Dog boarding", "Cat boarding"].includes(value)
  );
  const amenities = clean(formData.get("amenities")).split(",").map((item) => item.trim()).filter(Boolean).slice(0, 12);
  const priceRaw = clean(formData.get("price_from"));
  const price = priceRaw ? Number(priceRaw) : null;

  if (businessName.length < 2 || town.length < 1 || county.length < 1 || !petTypes.length || !services.length) {
    redirect("/dashboard?error=required");
  }
  if ((latitudeRaw && !longitudeRaw) || (!latitudeRaw && longitudeRaw) || (latitude !== null && (!Number.isFinite(latitude) || latitude < 49.8 || latitude > 55.9)) || (longitude !== null && (!Number.isFinite(longitude) || longitude < -6.5 || longitude > 2.1))) redirect("/dashboard?error=coordinates");
  for (const value of [photoUrl, websiteUrl, licenceEvidenceUrl, facebookUrl, instagramUrl, ...galleryUrls]) {
    if (value) { try { const parsed = new URL(value); if (!["http:", "https:"].includes(parsed.protocol)) throw new Error("url"); } catch { redirect("/dashboard?error=url"); } }
  }
  if (contactEmail && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(contactEmail)) redirect("/dashboard?error=email");
  if (price !== null && (!Number.isFinite(price) || price < 0 || price > 100000)) {
    redirect("/dashboard?error=price");
  }

  const baseSlug = slugify(businessName) || "pet-boarding";
  const slug = `${baseSlug}-${crypto.randomUUID().slice(0, 8)}`;
  const { data: created, error } = await supabase.from("provider_listings").insert({
    owner_id: user.id, slug, business_name: businessName, town, county, description,
    postcode_area: postcodeArea, public_address: address || null, full_postcode: fullPostcode || null,
    phone: phone || null, contact_email: contactEmail || null, website_url: websiteUrl || null,
    licence_number: licenceNumber || null, licensing_council: licensingCouncil || null,
    licence_evidence_url: licenceEvidenceUrl || null,
    social_links: Object.fromEntries([["Facebook", facebookUrl], ["Instagram", instagramUrl]].filter((entry) => entry[1])),
    latitude, longitude, photo_url: photoUrl || null,
    pet_types: petTypes, services, amenities, price_from: price,
  }).select("id").single();
  if (error || !created) redirect("/dashboard?error=save");
  if (galleryUrls.length) {
    const { error: photoError } = await supabase.from("provider_listing_photos").insert(galleryUrls.map((url, index) => ({ listing_id: created.id, photo_url: url, sort_order: index + 1 })));
    if (photoError) redirect("/dashboard?error=photos");
  }
  revalidatePath("/dashboard");
  redirect("/dashboard?submitted=1");
}

export async function signOutProvider() {
  const supabase = await createSupabaseServerClient();
  if (supabase) await supabase.auth.signOut();
  redirect("/");
}

export async function reviewProviderListing(formData: FormData) {
  const supabase = await createSupabaseServerClient();
  if (!supabase) redirect("/auth");
  const { data: { user } } = await supabase.auth.getUser();
  if (!user || user.app_metadata?.role !== "admin") redirect("/");
  const listingId = clean(formData.get("listing_id"));
  const decision = clean(formData.get("decision"));
  const notes = clean(formData.get("verification_notes"));
  const confirmed = formData.get("review_confirmed") === "on";
  if (!listingId || !["verify", "reject", "needs_review", "suspend"].includes(decision)) redirect("/admin?error=invalid");
  if (!confirmed || notes.length < 10) redirect("/admin?error=review-evidence");

  const { data: listing, error: listingError } = await supabase.from("provider_listings")
    .select("id,verification_status,services,licence_number,licensing_council,licence_evidence_url")
    .eq("id", listingId).maybeSingle();
  if (listingError || !listing) redirect("/admin?error=review");

  const licenceRequired = (listing.services ?? []).some((service: string) =>
    ["Kennels", "Home boarding", "Cattery", "Pet hotel", "Dog boarding", "Cat boarding"].includes(service)
  );
  if (decision === "verify" && licenceRequired &&
    (!listing.licence_number || !listing.licensing_council || !listing.licence_evidence_url)) {
    redirect("/admin?error=licence-evidence");
  }

  const nextStatus = decision === "verify" ? "verified" : decision === "reject" ? "rejected" : "needs_review";
  const listingStatus = decision === "verify" ? "published" : decision === "suspend" || decision === "reject" ? "suspended" : "draft";
  const { error } = await supabase.from("provider_listings").update({
    status: listingStatus,
    is_verified: decision === "verify",
    verification_status: nextStatus,
    verification_reviewed_at: new Date().toISOString(),
    verification_reviewed_by: user.id,
    verification_notes: notes,
    licence_checked_at: decision === "verify" && licenceRequired ? new Date().toISOString() : null,
  }).eq("id", listingId);
  if (error) redirect("/admin?error=review");

  const { error: eventError } = await supabase.from("provider_verification_events").insert({
    listing_id: listingId,
    actor_user_id: user.id,
    previous_status: listing.verification_status,
    new_status: nextStatus,
    evidence_reference: listing.licence_evidence_url,
    notes,
  });
  if (eventError) redirect("/admin?error=history");

  revalidatePath("/admin");
  revalidatePath("/search");
  revalidatePath("/providers", "layout");
  redirect("/admin?updated=1");
}


export async function updateProviderListing(formData: FormData) {
  const supabase = await createSupabaseServerClient();
  if (!supabase) redirect("/auth?message=configuration");
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) redirect("/auth");

  const listingId = clean(formData.get("listing_id"));
  const businessName = clean(formData.get("business_name"));
  const town = clean(formData.get("town"));
  const county = clean(formData.get("county"));
  const description = clean(formData.get("description"));
  const postcodeArea = clean(formData.get("postcode_area")).toUpperCase();
  const latitudeRaw = clean(formData.get("latitude"));
  const longitudeRaw = clean(formData.get("longitude"));
  const photoUrl = clean(formData.get("photo_url"));
  const galleryUrls = clean(formData.get("gallery_photo_urls")).split(/[\r\n,]+/).map((value) => value.trim()).filter(Boolean).slice(0, 8);
  const address = clean(formData.get("public_address"));
  const phone = clean(formData.get("phone"));
  const fullPostcode = clean(formData.get("full_postcode")).toUpperCase();
  const websiteUrl = clean(formData.get("website_url"));
  const contactEmail = clean(formData.get("contact_email")).toLowerCase();
  const licenceNumber = clean(formData.get("licence_number"));
  const licensingCouncil = clean(formData.get("licensing_council"));
  const licenceEvidenceUrl = clean(formData.get("licence_evidence_url"));
  const facebookUrl = clean(formData.get("facebook_url"));
  const instagramUrl = clean(formData.get("instagram_url"));
  const latitude = latitudeRaw ? Number(latitudeRaw) : null;
  const longitude = longitudeRaw ? Number(longitudeRaw) : null;
  const petTypes = formData.getAll("pet_types").filter((value): value is string =>
    typeof value === "string" && ["Dogs", "Cats", "Other pets"].includes(value)
  );
  const services = formData.getAll("services").filter((value): value is string =>
    typeof value === "string" && ["Kennels", "Home boarding", "Cattery", "Small pet boarding", "Pet hotel", "Dog boarding", "Cat boarding"].includes(value)
  );
  const amenities = clean(formData.get("amenities")).split(",").map((item) => item.trim()).filter(Boolean).slice(0, 12);
  const priceRaw = clean(formData.get("price_from"));
  const price = priceRaw ? Number(priceRaw) : null;

  if (!listingId) redirect("/dashboard?error=not-editable");
  if (businessName.length < 2 || town.length < 1 || county.length < 1 || !petTypes.length || !services.length) {
    redirect(`/dashboard/listings/${listingId}/edit?error=required`);
  }
  if ((latitudeRaw && !longitudeRaw) || (!latitudeRaw && longitudeRaw) || (latitude !== null && (!Number.isFinite(latitude) || latitude < 49.8 || latitude > 55.9)) || (longitude !== null && (!Number.isFinite(longitude) || longitude < -6.5 || longitude > 2.1))) redirect(`/dashboard/listings/${listingId}/edit?error=coordinates`);
  for (const value of [photoUrl, websiteUrl, licenceEvidenceUrl, facebookUrl, instagramUrl, ...galleryUrls]) {
    if (value) { try { const parsed = new URL(value); if (!["http:", "https:"].includes(parsed.protocol)) throw new Error("url"); } catch { redirect(`/dashboard/listings/${listingId}/edit?error=url`); } }
  }
  if (contactEmail && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(contactEmail)) redirect(`/dashboard/listings/${listingId}/edit?error=email`);
  if (price !== null && (!Number.isFinite(price) || price < 0 || price > 100000)) {
    redirect(`/dashboard/listings/${listingId}/edit?error=price`);
  }

  const { data, error } = await supabase.from("provider_listings").update({
    business_name: businessName,
    town,
    county,
    description,
    postcode_area: postcodeArea,
    public_address: address || null,
    full_postcode: fullPostcode || null,
    phone: phone || null,
    contact_email: contactEmail || null,
    website_url: websiteUrl || null,
    licence_number: licenceNumber || null,
    licensing_council: licensingCouncil || null,
    licence_evidence_url: licenceEvidenceUrl || null,
    social_links: Object.fromEntries([["Facebook", facebookUrl], ["Instagram", instagramUrl]].filter((entry) => entry[1])),
    pet_types: petTypes,
    services,
    amenities,
    price_from: price,
    latitude,
    longitude,
    photo_url: photoUrl || null
  }).eq("id", listingId).eq("owner_id", user.id).eq("status", "draft").eq("is_verified", false).select("id").maybeSingle();

  if (error || !data) redirect(`/dashboard/listings/${listingId}/edit?error=not-editable`);
  const { error: deletePhotosError } = await supabase.from("provider_listing_photos").delete().eq("listing_id", listingId);
  if (deletePhotosError) redirect(`/dashboard/listings/${listingId}/edit?error=photos`);
  if (galleryUrls.length) {
    const { error: photoError } = await supabase.from("provider_listing_photos").insert(galleryUrls.map((url, index) => ({ listing_id: listingId, photo_url: url, sort_order: index + 1 })));
    if (photoError) redirect(`/dashboard/listings/${listingId}/edit?error=photos`);
  }
  revalidatePath("/dashboard");
  revalidatePath("/admin");
  redirect("/dashboard?updated=1");
}


export async function submitProviderEnquiry(formData: FormData) {
  const supabase = await createSupabaseServerClient();
  if (!supabase) redirect("/providers?error=unavailable");
  const listingId = clean(formData.get("listing_id"));
  const senderName = clean(formData.get("sender_name"));
  const senderEmail = clean(formData.get("sender_email")).toLowerCase();
  const senderPhone = clean(formData.get("sender_phone"));
  const message = clean(formData.get("message"));
  if (!listingId || senderName.length < 2 || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(senderEmail) || message.length < 10) {
    redirect("/search?error=enquiry");
  }
  const { error } = await supabase.from("provider_enquiries").insert({
    listing_id: listingId, sender_name: senderName, sender_email: senderEmail,
    sender_phone: senderPhone || null, message,
  });
  if (error) redirect("/search?error=enquiry");
  redirect("/search?enquiry=sent");
}

export async function createProviderClaimRequest(formData: FormData) {
  const supabase = await createSupabaseServerClient();
  if (!supabase) redirect("/auth");
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) redirect("/auth");
  const listingId = clean(formData.get("listing_id"));
  const claimantName = clean(formData.get("claimant_name"));
  const claimantEmail = clean(formData.get("claimant_email")).toLowerCase();
  const claimantRole = clean(formData.get("claimant_role"));
  const message = clean(formData.get("message"));
  const evidenceUrl = clean(formData.get("evidence_url"));
  if (!listingId || claimantName.length < 2 || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(claimantEmail)) redirect("/search?claim=invalid");
  if (evidenceUrl) { try { const parsed = new URL(evidenceUrl); if (!["http:", "https:"].includes(parsed.protocol)) redirect("/search?claim=invalid"); } catch { redirect("/search?claim=invalid"); } }
  const { error } = await supabase.from("provider_claim_requests").insert({
    listing_id: listingId, claimant_user_id: user.id, claimant_name: claimantName,
    claimant_email: claimantEmail, claimant_role: claimantRole || "owner",
    message, evidence_url: evidenceUrl || null,
  });
  if (error) redirect("/search?claim=failed");
  redirect("/dashboard?claim=submitted");
}


export async function reviewProviderClaimRequest(formData: FormData) {
  const supabase = await createSupabaseServerClient();
  if (!supabase) redirect("/auth");
  const { data: { user } } = await supabase.auth.getUser();
  if (!user || user.app_metadata?.role !== "admin") redirect("/");
  const claimId = clean(formData.get("claim_id"));
  const decision = clean(formData.get("decision"));
  const notes = clean(formData.get("review_notes"));
  if (!claimId || !["approved", "rejected", "needs_review"].includes(decision) || notes.length < 5) redirect("/admin?error=claim-review");
  const { data: claim, error: claimError } = await supabase.from("provider_claim_requests")
    .select("id,listing_id,claimant_user_id,status").eq("id", claimId).maybeSingle();
  if (claimError || !claim) redirect("/admin?error=claim-review");
  const { error: updateClaimError } = await supabase.from("provider_claim_requests").update({
    status: decision, reviewed_by: user.id, reviewed_at: new Date().toISOString(), review_notes: notes,
  }).eq("id", claimId);
  if (updateClaimError) redirect("/admin?error=claim-review");
  if (decision === "approved") {
    const { error: transferError } = await supabase.from("provider_listings")
      .update({ owner_id: claim.claimant_user_id }).eq("id", claim.listing_id);
    if (transferError) redirect("/admin?error=claim-transfer");
  }
  revalidatePath("/admin");
  revalidatePath("/dashboard");
  redirect("/admin?updated=1");
}
