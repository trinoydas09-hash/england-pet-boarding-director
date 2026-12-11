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
  const latitude = latitudeRaw ? Number(latitudeRaw) : null;
  const longitude = longitudeRaw ? Number(longitudeRaw) : null;
  const petTypes = formData.getAll("pet_types").filter((value): value is string =>
    typeof value === "string" && ["Dogs", "Cats", "Other pets"].includes(value)
  );
  const services = formData.getAll("services").filter((value): value is string =>
    typeof value === "string" && ["Kennels", "Home boarding", "Cattery", "Small pet boarding"].includes(value)
  );
  const amenities = clean(formData.get("amenities")).split(",").map((item) => item.trim()).filter(Boolean).slice(0, 12);
  const priceRaw = clean(formData.get("price_from"));
  const price = priceRaw ? Number(priceRaw) : null;

  if (businessName.length < 2 || town.length < 1 || county.length < 1 || !petTypes.length || !services.length) {
    redirect("/dashboard?error=required");
  }
  if ((latitudeRaw && !longitudeRaw) || (!latitudeRaw && longitudeRaw) || (latitude !== null && (!Number.isFinite(latitude) || latitude < 49.8 || latitude > 55.9)) || (longitude !== null && (!Number.isFinite(longitude) || longitude < -6.5 || longitude > 2.1))) redirect("/dashboard?error=coordinates");
  if (photoUrl) { try { const parsed = new URL(photoUrl); if (!["http:", "https:"].includes(parsed.protocol)) redirect("/dashboard?error=photo"); } catch { redirect("/dashboard?error=photo"); } }
  if (price !== null && (!Number.isFinite(price) || price < 0 || price > 100000)) {
    redirect("/dashboard?error=price");
  }

  const baseSlug = slugify(businessName) || "pet-boarding";
  const slug = `${baseSlug}-${crypto.randomUUID().slice(0, 8)}`;
  const { error } = await supabase.from("provider_listings").insert({
    owner_id: user.id,
    slug,
    business_name: businessName,
    town,
    county,
    description,
    postcode_area: postcodeArea,
    pet_types: petTypes,
    services,
    amenities,
    price_from: price,
  });
  if (error) redirect("/dashboard?error=save");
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
  if (!listingId || !["publish", "suspend"].includes(decision)) redirect("/admin?error=invalid");

  const { error } = await supabase.from("provider_listings")
    .update({
      status: decision === "publish" ? "published" : "suspended",
      is_verified: decision === "publish"
    })
    .eq("id", listingId);
  if (error) redirect("/admin?error=review");
  revalidatePath("/admin");
  revalidatePath("/search");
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
  const latitude = latitudeRaw ? Number(latitudeRaw) : null;
  const longitude = longitudeRaw ? Number(longitudeRaw) : null;
  const petTypes = formData.getAll("pet_types").filter((value): value is string =>
    typeof value === "string" && ["Dogs", "Cats", "Other pets"].includes(value)
  );
  const services = formData.getAll("services").filter((value): value is string =>
    typeof value === "string" && ["Kennels", "Home boarding", "Cattery", "Small pet boarding"].includes(value)
  );
  const amenities = clean(formData.get("amenities")).split(",").map((item) => item.trim()).filter(Boolean).slice(0, 12);
  const priceRaw = clean(formData.get("price_from"));
  const price = priceRaw ? Number(priceRaw) : null;

  if (!listingId) redirect("/dashboard?error=not-editable");
  if (businessName.length < 2 || town.length < 1 || county.length < 1 || !petTypes.length || !services.length) {
    redirect(`/dashboard/listings/${listingId}/edit?error=required`);
  }
  if ((latitudeRaw && !longitudeRaw) || (!latitudeRaw && longitudeRaw) || (latitude !== null && (!Number.isFinite(latitude) || latitude < 49.8 || latitude > 55.9)) || (longitude !== null && (!Number.isFinite(longitude) || longitude < -6.5 || longitude > 2.1))) redirect(`/dashboard/listings/${listingId}/edit?error=coordinates`);
  if (photoUrl) { try { const parsed = new URL(photoUrl); if (!["http:", "https:"].includes(parsed.protocol)) redirect(`/dashboard/listings/${listingId}/edit?error=photo`); } catch { redirect(`/dashboard/listings/${listingId}/edit?error=photo`); } }
  if (price !== null && (!Number.isFinite(price) || price < 0 || price > 100000)) {
    redirect(`/dashboard/listings/${listingId}/edit?error=price`);
  }

  const { data, error } = await supabase.from("provider_listings").update({
    business_name: businessName,
    town,
    county,
    description,
    postcode_area: postcodeArea,
    pet_types: petTypes,
    services,
    amenities,
    price_from: price,
    latitude,
    longitude,
    photo_url: photoUrl || null
  }).eq("id", listingId).eq("owner_id", user.id).eq("status", "draft").eq("is_verified", false).select("id").maybeSingle();

  if (error || !data) redirect(`/dashboard/listings/${listingId}/edit?error=not-editable`);
  revalidatePath("/dashboard");
  revalidatePath("/admin");
  redirect("/dashboard?updated=1");
}
