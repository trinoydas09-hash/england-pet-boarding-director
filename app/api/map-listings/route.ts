import { NextRequest, NextResponse } from "next/server";
import { createSupabaseServerClient } from "@/lib/supabase/server";
export const dynamic = "force-dynamic";

const clean = (value: string | null) => (value ?? "").trim().replace(/[%,_()"]/g, "").slice(0, 100);

export async function GET(request: NextRequest) {
  const supabase = await createSupabaseServerClient();
  if (!supabase) return NextResponse.json({ listings: [] });
  const params = request.nextUrl.searchParams;
  const location = clean(params.get("location"));
  const pet = clean(params.get("pet")).toLowerCase();
  const service = clean(params.get("service")).toLowerCase();
  let query = supabase.from("provider_listings")
    .select("id, slug, business_name, town, county, pet_types, services, latitude, longitude, photo_url")
    .eq("status", "published").eq("is_verified", true)
    .not("latitude", "is", null).not("longitude", "is", null).select("id, slug, business_name, town, county, pet_types, services, latitude, longitude, photo_url", { count: "exact" });
  if (location) query = query.or(`town.ilike.%${location}%,county.ilike.%${location}%,postcode_area.ilike.%${location}%`);
  if (pet && pet !== "all") query = query.contains("pet_types", [pet === "other pets" ? "Other pets" : pet[0].toUpperCase() + pet.slice(1)]);
  if (service && service !== "all") { const serviceValue: Record<string,string> = { kennels:"Kennels", "home boarding":"Home boarding", cattery:"Cattery", "small pet boarding":"Small pet boarding" }; if (serviceValue[service]) query = query.contains("services", [serviceValue[service]]); }
  const { data, error } = await query;
  if (error) return NextResponse.json({ listings: [], error: "Unable to load map listings." }, { status: 503 });
  const listings = (data ?? []).filter(r => Number.isFinite(r.latitude) && Number.isFinite(r.longitude) && r.latitude >= 49.8 && r.latitude <= 55.9 && r.longitude >= -6.5 && r.longitude <= 2.1)
    .map(r => ({ id:r.id, slug:r.slug, name:r.business_name, town:r.town, county:r.county, petTypes:r.pet_types ?? [], services:r.services ?? [], latitude:r.latitude, longitude:r.longitude, photoUrl:r.photo_url }));
  return NextResponse.json({ listings }, { headers: { "Cache-Control": "private, max-age=20, stale-while-revalidate=40" } });
}