import { NextRequest, NextResponse } from "next/server";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { resolveProviderPhotoUrls } from "@/lib/providers";
import { filterPreviewDemoListings } from "@/lib/demo-listings";

export const dynamic = "force-dynamic";

type MapRow = {
  id: string; slug: string; business_name: string; town: string; county: string;
  postcode_area: string | null; full_postcode: string | null; pet_types: string[] | null;
  services: string[] | null; amenities: string[] | null; price_from: number | null;
  latitude: number; longitude: number; photo_url: string | null;
  verification_status: string;
};

const clean = (value: string | null) => (value ?? "").trim().replace(/[%,_()"]/g, "").slice(0, 100);

export async function GET(request: NextRequest) {
  const supabase = await createSupabaseServerClient();
  if (!supabase) return NextResponse.json({ listings: [], totalCount: 0 });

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

  // PostgREST's chained conditional filters exceed TypeScript's recursive inference depth.
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  let query: any = supabase.from("provider_listings")
    .select("id,slug,business_name,town,county,postcode_area,full_postcode,pet_types,services,amenities,price_from,latitude,longitude,photo_url,verification_status", { count: "exact" })
    .eq("status", "published").eq("is_verified", true).eq("verification_status", "verified")
    .not("latitude", "is", null).not("longitude", "is", null);

  if (location) query = query.or(`town.ilike.%${location}%,county.ilike.%${location}%,postcode_area.ilike.%${location}%,full_postcode.ilike.%${location}%,public_address.ilike.%${location}%`);
  if (pet && pet !== "all") {
    const value = pet === "other pets" ? "Other pets" : pet[0].toUpperCase() + pet.slice(1);
    query = query.contains("pet_types", [value]);
  }
  const serviceValues: Record<string, string> = {
    kennels: "Kennels", "home boarding": "Home boarding", cattery: "Cattery",
    "small pet boarding": "Small pet boarding", "pet hotel": "Pet hotel", "dog boarding": "Dog boarding", "cat boarding": "Cat boarding",
  };
  if (serviceValues[service]) query = query.contains("services", [serviceValues[service]]);
  if (facility) query = query.contains("amenities", [facility]);
  if (minPrice !== null && Number.isFinite(minPrice) && minPrice >= 0) query = query.gte("price_from", minPrice);
  if (maxPrice !== null && Number.isFinite(maxPrice) && maxPrice >= 0) query = query.lte("price_from", maxPrice);
  if (licence === "details") query = query.not("licence_number", "is", null);
  if (licence === "reviewed") query = query.not("licence_checked_at", "is", null);

  query = query.order("id", { ascending: true });
  const first = await query.range(0, 999);
  if (first.error) return NextResponse.json({ listings: [], error: "Unable to load verified listings." }, { status: 503 });
  const totalCount = first.count ?? 0;
  if (totalCount > 10000) return NextResponse.json({ listings: [], totalCount, error: "More than 10,000 mapped providers match. Narrow your filters." }, { status: 413 });

  const rows: MapRow[] = (first.data ?? []) as MapRow[];
  for (let offset = 1000; offset < totalCount; offset += 1000) {
    const page = await query.range(offset, Math.min(offset + 999, totalCount - 1));
    if (page.error) return NextResponse.json({ listings: [], error: "Unable to load all map listings." }, { status: 503 });
    rows.push(...((page.data ?? []) as MapRow[]));
  }

  const mappableRows = rows.filter((row) => Number.isFinite(row.latitude) && Number.isFinite(row.longitude)
    && row.latitude >= 49.8 && row.latitude <= 55.9 && row.longitude >= -6.5 && row.longitude <= 2.1);
  const resolvedPhotoUrls = await resolveProviderPhotoUrls(
    supabase,
    mappableRows.map((row) => row.photo_url ?? "")
  );
  const listings = mappableRows.map((row, index) => ({
    id: row.id, slug: row.slug, name: row.business_name, town: row.town, county: row.county,
    postcodeArea: row.postcode_area, fullPostcode: row.full_postcode, petTypes: row.pet_types ?? [],
    services: row.services ?? [], amenities: row.amenities ?? [], priceFrom: row.price_from,
    latitude: row.latitude, longitude: row.longitude, photoUrl: resolvedPhotoUrls[index] || null,
    verificationStatus: row.verification_status,
  }));

  const demoListings = process.env.VERCEL_ENV === "preview"
    ? filterPreviewDemoListings({ location, pet, service, facility, licence, minPrice, maxPrice }).map((item) => ({
        id: item.id, slug: item.slug, name: item.name, town: item.town, county: item.county,
        postcodeArea: item.postcodeArea, fullPostcode: null, petTypes: item.petTypes,
        services: item.services ?? [item.service], amenities: item.features, priceFrom: item.priceFrom,
        latitude: item.latitude, longitude: item.longitude, photoUrl: item.photoUrl,
        verificationStatus: "pending", demo: true,
      }))
    : [];
  const combinedListings = [...listings, ...demoListings];
  return NextResponse.json({ listings: combinedListings, totalCount: combinedListings.length }, {
    headers: { "Cache-Control": "private, max-age=20, stale-while-revalidate=40" },
  });
}
