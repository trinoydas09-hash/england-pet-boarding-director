import { NextRequest, NextResponse } from "next/server";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { resolveProviderPhotoUrls } from "@/lib/providers";
import { filterPreviewDemoListings } from "@/lib/demo-listings";

export const dynamic = "force-dynamic";

const clean = (value: string | null) => (value ?? "").trim().replace(/[%,_()"]/g, "").slice(0, 100);

export async function GET(request: NextRequest) {
  const supabase = await createSupabaseServerClient();
  if (!supabase) return NextResponse.json({ listings: [], totalCount: 0, page: 1, pageSize: 8 });
  const params = request.nextUrl.searchParams;
  const location = clean(params.get("location"));
  const pet = clean(params.get("pet")).toLowerCase();
  const service = clean(params.get("service")).toLowerCase();
  const facility = clean(params.get("facility")).toLowerCase();
  const licence = clean(params.get("licence")).toLowerCase();
  const minPriceRaw = params.get("minPrice");
  const maxPriceRaw = params.get("maxPrice");
  const minPrice = minPriceRaw ? Number(minPriceRaw) : null;
  const maxPrice = maxPriceRaw ? Number(maxPriceRaw) : null;
  const sort = clean(params.get("sort")).toLowerCase();
  const page = Math.max(1, Math.min(10000, Number(params.get("page")) || 1));
  const pageSize = 8;

  // PostgREST's conditional filter builder exceeds TS's recursive inference depth here.
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  let query: any = supabase.from("provider_listings")
    .select("id,slug,business_name,town,county,postcode_area,full_postcode,public_address,pet_types,services,amenities,price_from,latitude,longitude,photo_url,phone,contact_email,website_url,licence_number,licensing_council,licence_checked_at", { count: "exact" })
    .eq("status", "published").eq("is_verified", true).eq("verification_status", "verified");

  if (location) query = query.or(`town.ilike.%${location}%,county.ilike.%${location}%,postcode_area.ilike.%${location}%,full_postcode.ilike.%${location}%,public_address.ilike.%${location}%`);
  if (pet && pet !== "all") {
    const value = pet === "other pets" ? "Other pets" : pet[0].toUpperCase() + pet.slice(1);
    query = query.contains("pet_types", [value]);
  }
  const serviceValues: Record<string, string> = {
    kennels: "Kennels", "home boarding": "Home boarding", cattery: "Cattery",
    "small pet boarding": "Small pet boarding", "pet hotel": "Pet hotel",
    "dog boarding": "Dog boarding", "cat boarding": "Cat boarding",
  };
  if (serviceValues[service]) query = query.contains("services", [serviceValues[service]]);
  if (facility) query = query.contains("amenities", [facility]);
  if (minPrice !== null && Number.isFinite(minPrice) && minPrice >= 0) query = query.gte("price_from", minPrice);
  if (maxPrice !== null && Number.isFinite(maxPrice) && maxPrice >= 0) query = query.lte("price_from", maxPrice);
  if (licence === "details") query = query.not("licence_number", "is", null);
  if (licence === "reviewed") query = query.not("licence_checked_at", "is", null);

  if (sort === "price-low") query = query.order("price_from", { ascending: true, nullsFirst: false });
  else if (sort === "price-high") query = query.order("price_from", { ascending: false, nullsFirst: false });
  else if (sort === "town") query = query.order("town", { ascending: true });
  else query = query.order("business_name", { ascending: true });

  query = query.order("id", { ascending: true });
  const previewDemos = process.env.VERCEL_ENV === "preview"
    ? filterPreviewDemoListings({ location, pet, service, facility, licence, minPrice, maxPrice })
    : [];
  const combinedOffset = (page - 1) * pageSize;
  const pageDemoListings = previewDemos.slice(combinedOffset, combinedOffset + pageSize);
  const liveOffset = Math.max(0, combinedOffset - previewDemos.length);
  const liveSlots = Math.max(0, pageSize - pageDemoListings.length);
  const { data, error, count } = await query.range(
    liveSlots > 0 ? liveOffset : 0,
    liveSlots > 0 ? liveOffset + liveSlots - 1 : 0
  );
  if (error) return NextResponse.json({ listings: [], totalCount: 0, error: "Unable to load verified search results." }, { status: 503 });

  const rows = (liveSlots > 0 ? data ?? [] : []) as Record<string, unknown>[];
  const resolvedPhotoUrls = await resolveProviderPhotoUrls(
    supabase,
    rows.map((row) => typeof row.photo_url === "string" ? row.photo_url : "")
  );
  const liveListings = rows.map((row: Record<string, unknown>, index: number) => ({
    id: String(row.id), slug: String(row.slug), name: String(row.business_name),
    town: String(row.town), county: String(row.county),
    postcodeArea: typeof row.postcode_area === "string" ? row.postcode_area : null,
    fullPostcode: typeof row.full_postcode === "string" ? row.full_postcode : null,
    address: typeof row.public_address === "string" ? row.public_address : null,
    petTypes: Array.isArray(row.pet_types) ? row.pet_types : [],
    services: Array.isArray(row.services) ? row.services : [],
    amenities: Array.isArray(row.amenities) ? row.amenities : [],
    priceFrom: row.price_from === null ? null : Number(row.price_from),
    latitude: typeof row.latitude === "number" ? row.latitude : null,
    longitude: typeof row.longitude === "number" ? row.longitude : null,
    photoUrl: resolvedPhotoUrls[index] || null,
    phone: typeof row.phone === "string" ? row.phone : null,
    email: typeof row.contact_email === "string" ? row.contact_email : null,
    website: typeof row.website_url === "string" ? row.website_url : null,
    licenceNumber: typeof row.licence_number === "string" ? row.licence_number : null,
    licensingCouncil: typeof row.licensing_council === "string" ? row.licensing_council : null,
    licenceCheckedAt: typeof row.licence_checked_at === "string" ? row.licence_checked_at : null,
  }));

  const demoListings = pageDemoListings.map((item) => ({
    id: item.id, slug: item.slug, name: item.name, town: item.town, county: item.county,
    postcodeArea: item.postcodeArea, fullPostcode: null, address: null,
    petTypes: item.petTypes, services: item.services ?? [item.service], amenities: item.features,
    priceFrom: item.priceFrom, latitude: item.latitude, longitude: item.longitude, photoUrl: item.photoUrl,
    phone: null, email: null, website: null, licenceNumber: null, licensingCouncil: null, licenceCheckedAt: null,
    demo: true,
  }));
  const listings = [...demoListings, ...liveListings];
  return NextResponse.json({ listings, totalCount: (count ?? 0) + previewDemos.length, page, pageSize }, {
    headers: { "Cache-Control": "private, max-age=20, stale-while-revalidate=40" },
  });
}
