"use server";

import { createHash } from "node:crypto";
import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { requireAdminAal2 } from "@/lib/supabase/admin";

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

  if (businessName.length < 2 || businessName.length > 120 || town.length < 1 || town.length > 100 || county.length < 1 || county.length > 100 || postcodeArea.length > 8 || description.length > 5000 || !petTypes.length || !services.length) {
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
    phone: phone || null, contact_email: contactEmail || null, website_url: null,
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
  const { supabase } = await requireAdminAal2();
  const listingId = clean(formData.get("listing_id"));
  const decision = clean(formData.get("decision"));
  const notes = clean(formData.get("verification_notes"));
  const confirmed = formData.get("review_confirmed") === "on";
  if (!listingId || !["verify", "reject", "needs_review", "suspend"].includes(decision)) redirect("/admin?error=invalid");
  if (!confirmed || notes.length < 10 || notes.length > 3000) redirect("/admin?error=review-evidence");

  const { error } = await supabase.rpc("admin_review_provider_listing", {
    p_listing_id: listingId,
    p_decision: decision,
    p_notes: notes,
  });
  if (error) {
    const message = error.message.toLowerCase();
    if (message.includes("licence evidence")) redirect("/admin?error=licence-evidence");
    if (message.includes("multi-factor")) redirect("/admin?error=aal2");
    redirect("/admin?error=review");
  }

  revalidatePath("/admin");
  revalidatePath("/admin/businesses");
  revalidatePath("/admin/providers");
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
  if (businessName.length < 2 || businessName.length > 120 || town.length < 1 || town.length > 100 || county.length < 1 || county.length > 100 || postcodeArea.length > 8 || description.length > 5000 || !petTypes.length || !services.length) {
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
  if (websiteUrl) {
    const { data: hasPaidWebsite } = await supabase.rpc("listing_has_active_paid_plan", { p_listing_id: listingId });
    if (!hasPaidWebsite) redirect(`/dashboard/listings/${listingId}/edit?error=paid-plan`);
  }

  const { data, error } = await supabase.from("provider_listings").update({
    status: "draft",
    is_verified: false,
    verification_status: "pending",
    verification_reviewed_at: null,
    verification_reviewed_by: null,
    verification_notes: null,
    licence_checked_at: null,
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
  }).eq("id", listingId).eq("owner_id", user.id).select("id,slug").maybeSingle();

  if (error || !data) redirect(`/dashboard/listings/${listingId}/edit?error=not-editable`);
  const { error: deletePhotosError } = await supabase.from("provider_listing_photos").delete().eq("listing_id", listingId);
  if (deletePhotosError) redirect(`/dashboard/listings/${listingId}/edit?error=photos`);
  if (galleryUrls.length) {
    const { error: photoError } = await supabase.from("provider_listing_photos").insert(galleryUrls.map((url, index) => ({ listing_id: listingId, photo_url: url, sort_order: index + 1 })));
    if (photoError) redirect(`/dashboard/listings/${listingId}/edit?error=photos`);
  }
  revalidatePath("/dashboard");
  revalidatePath("/admin");
  revalidatePath("/search");
  revalidatePath("/providers/" + data.slug);
  revalidatePath("/providers", "layout");
  revalidatePath("/sitemap.xml");
  redirect("/dashboard?updated=1");
}


export async function submitContactMessage(formData: FormData) {
  const supabase = await createSupabaseServerClient();
  if (!supabase) redirect("/contact?error=unavailable");

  const honeypot = clean(formData.get("company_website"));
  if (honeypot) redirect("/contact?sent=1");

  const name = clean(formData.get("name"));
  const email = clean(formData.get("email")).toLowerCase();
  const category = clean(formData.get("category"));
  const subject = clean(formData.get("subject"));
  const message = clean(formData.get("message"));

  if (name.length < 2 || name.length > 120
    || email.length > 254 || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)
    || !["general", "privacy", "listing", "technical"].includes(category)
    || subject.length < 3 || subject.length > 160
    || message.length < 10 || message.length > 4000) {
    redirect("/contact?error=validation");
  }

  const emailHash = createHash("sha256").update(email).digest("hex");
  const { data: withinLimit, error: limitError } = await supabase.rpc("consume_contact_message_rate_limit", {
    p_email_hash: emailHash,
  });
  if (limitError || withinLimit !== true) redirect("/contact?error=limit");

  const { error } = await supabase.from("contact_messages").insert({
    name, email, category, subject, message,
  });
  if (error) redirect("/contact?error=unavailable");
  redirect("/contact?sent=1");
}

export async function updateContactMessageStatus(formData: FormData) {
  const { supabase } = await requireAdminAal2();
  const messageId = clean(formData.get("message_id"));
  const status = clean(formData.get("status"));
  if (!messageId || !["new", "in_progress", "closed"].includes(status)) redirect("/admin/messages?error=invalid");
  const { error } = await supabase.from("contact_messages").update({ status }).eq("id", messageId);
  if (error) redirect("/admin/messages?error=save");
  revalidatePath("/admin/messages");
  redirect("/admin/messages?updated=1");
}

export async function submitProviderEnquiry(formData: FormData) {
  const supabase = await createSupabaseServerClient();
  if (!supabase) redirect("/search?error=unavailable");
  const listingId = clean(formData.get("listing_id"));
  const senderName = clean(formData.get("sender_name"));
  const senderEmail = clean(formData.get("sender_email")).toLowerCase();
  const senderPhone = clean(formData.get("sender_phone"));
  const message = clean(formData.get("message"));
  const honeypot = clean(formData.get("company_website"));
  if (honeypot) redirect("/search?error=enquiry");
  if (!listingId || senderName.length < 2 || senderName.length > 120
    || senderEmail.length > 254
    || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(senderEmail)
    || senderPhone.length > 40 || message.length < 10 || message.length > 3000) {
    redirect("/search?error=enquiry");
  }
  const { data: listing } = await supabase.from("provider_listings")
    .select("slug").eq("id", listingId).eq("status", "published")
    .eq("is_verified", true).eq("verification_status", "verified").maybeSingle();
  if (!listing) redirect("/search?error=enquiry");
  const returnTo = "/providers/" + encodeURIComponent(listing.slug);
  const emailHash = createHash("sha256").update(senderEmail).digest("hex");
  const { data: withinLimit, error: rateLimitError } = await supabase.rpc("consume_provider_enquiry_rate_limit", {
    p_listing_id: listingId,
    p_email_hash: emailHash,
  });
  if (rateLimitError || withinLimit !== true) redirect(returnTo + "?error=enquiry-limit");

  const { error } = await supabase.from("provider_enquiries").insert({
    listing_id: listingId, sender_name: senderName, sender_email: senderEmail,
    sender_phone: senderPhone || null, message,
  });
  if (error) redirect(returnTo + "?error=enquiry");
  redirect(returnTo + "?enquiry=sent");
}

export async function createProviderClaimRequest(formData: FormData) {
  const supabase = await createSupabaseServerClient();
  if (!supabase) redirect("/auth?message=configuration");
  const listingId = clean(formData.get("listing_id"));
  const claimantName = clean(formData.get("claimant_name"));
  const claimantEmail = clean(formData.get("claimant_email")).toLowerCase();
  const claimantRole = clean(formData.get("claimant_role"));
  const message = clean(formData.get("message"));
  const evidenceUrl = clean(formData.get("evidence_url"));
  if (!listingId || claimantName.length < 2 || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(claimantEmail)) redirect("/search?claim=invalid");
  if (evidenceUrl) { try { const parsed = new URL(evidenceUrl); if (!["http:", "https:"].includes(parsed.protocol)) redirect("/search?claim=invalid"); } catch { redirect("/search?claim=invalid"); } }
  const { data: listing } = await supabase.from("provider_listings")
    .select("slug").eq("id", listingId).eq("status", "published")
    .eq("is_verified", true).eq("verification_status", "verified").maybeSingle();
  if (!listing) redirect("/search?claim=failed");
  const returnTo = "/providers/" + encodeURIComponent(listing.slug);
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) redirect("/auth?next=" + encodeURIComponent(returnTo));
  const { error } = await supabase.from("provider_claim_requests").insert({
    listing_id: listingId, claimant_user_id: user.id, claimant_name: claimantName,
    claimant_email: claimantEmail, claimant_role: claimantRole || "owner",
    message, evidence_url: evidenceUrl || null,
  });
  if (error) redirect(returnTo + "?claim=failed");
  redirect(returnTo + "?claim=submitted");
}

export async function reviewProviderClaimRequest(formData: FormData) {
  const { supabase } = await requireAdminAal2();
  const claimId = clean(formData.get("claim_id"));
  const decision = clean(formData.get("decision"));
  const notes = clean(formData.get("review_notes"));
  if (!claimId || !["approved", "rejected", "needs_review"].includes(decision) || notes.length < 5 || notes.length > 3000) {
    redirect("/admin?error=claim-review");
  }

  const { error } = await supabase.rpc("admin_review_provider_claim", {
    p_claim_id: claimId,
    p_decision: decision,
    p_notes: notes,
  });
  if (error) redirect("/admin?error=claim-review");

  revalidatePath("/admin");
  revalidatePath("/admin/businesses");
  revalidatePath("/admin/providers");
  revalidatePath("/dashboard");
  revalidatePath("/search");
  redirect("/admin?updated=1");
}


export async function updateProviderWebsite(formData: FormData) {
  const supabase = await createSupabaseServerClient();
  if (!supabase) redirect("/auth?message=configuration");
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) redirect("/auth");

  const listingId = clean(formData.get("listing_id"));
  const websiteUrl = clean(formData.get("website_url"));
  if (!listingId) redirect("/dashboard?error=website");
  if (websiteUrl) {
    try {
      const parsed = new URL(websiteUrl);
      if (!["http:", "https:"].includes(parsed.protocol)) throw new Error("Invalid URL");
    } catch {
      redirect(`/dashboard/listings/${listingId}/website?error=url`);
    }
  }

  const { data: hasPaidWebsite } = await supabase.rpc("listing_has_active_paid_plan", { p_listing_id: listingId });
  if (!hasPaidWebsite) redirect(`/dashboard/listings/${listingId}/website?error=paid-plan`);

  const { data, error } = await supabase.from("provider_listings")
    .update({ website_url: websiteUrl || null, updated_at: new Date().toISOString() })
    .eq("id", listingId).eq("owner_id", user.id).select("slug").maybeSingle();
  if (error || !data) redirect(`/dashboard/listings/${listingId}/website?error=save`);

  revalidatePath("/dashboard");
  revalidatePath("/providers/" + data.slug);
  redirect(`/dashboard/listings/${listingId}/website?updated=1`);
}
