import { createSupabaseServerClient } from "@/lib/supabase/server";
import { previewDemoListings } from "@/lib/demo-listings";

export type PetType = "Dogs" | "Cats" | "Other pets";
export type ServiceType = "Kennels" | "Home boarding" | "Cattery" | "Small pet boarding" | "Pet hotel" | "Dog boarding" | "Cat boarding";

export type Provider = {
  id?: string;
  slug: string;
  name: string;
  town: string;
  county: string;
  postcodeArea: string;
  petTypes: PetType[];
  service: ServiceType;
  services?: ServiceType[];
  description: string;
  features: string[];
  priceFrom: number | null;
  sample: boolean;
  address?: string | null;
  fullPostcode?: string | null;
  phone?: string | null;
  email?: string | null;
  website?: string | null;
  licenceNumber?: string | null;
  licensingCouncil?: string | null;
  licenceCheckedAt?: string | null;
  verificationStatus?: "pending" | "verified" | "rejected" | "needs_review";
  photos?: { id: string; url: string; alt: string }[];
  socialLinks?: Record<string, string>;
};

type ProviderFilters = {
  location?: string;
  pet?: string;
  service?: string;
  sort?: string;
};

export const providers: Provider[] = [
  {
    slug: "sample-dog-boarding-bristol",
    name: "Example Dog Boarding",
    town: "Bristol",
    county: "Bristol",
    postcodeArea: "BS",
    petTypes: ["Dogs"],
    service: "Home boarding",
    description: "A demonstration profile showing how a local dog boarding provider could appear in PawStay.",
    features: ["Home environment", "Daily updates", "Meet and greet"],
    priceFrom: 28,
    sample: true
  },
  {
    slug: "sample-cat-boarding-manchester",
    name: "Example Cat Boarding",
    town: "Manchester",
    county: "Greater Manchester",
    postcodeArea: "M",
    petTypes: ["Cats"],
    service: "Cattery",
    description: "A demonstration cattery profile. This is placeholder content, not a real business.",
    features: ["Indoor spaces", "Separate cat areas", "Owner contact"],
    priceFrom: 18,
    sample: true
  },
  {
    slug: "sample-pet-boarding-london",
    name: "Example Pet Boarding",
    town: "London",
    county: "Greater London",
    postcodeArea: "E",
    petTypes: ["Dogs", "Cats", "Other pets"],
    service: "Small pet boarding",
    description: "A sample multi-pet listing for previewing the directory layout and filters.",
    features: ["Multiple pet types", "Flexible enquiries", "Sample profile"],
    priceFrom: 22,
    sample: true
  },
  {
    slug: "sample-dog-kennels-leeds",
    name: "Example Dog Kennels",
    town: "Leeds",
    county: "West Yorkshire",
    postcodeArea: "LS",
    petTypes: ["Dogs"],
    service: "Kennels",
    description: "An example kennel listing used only to demonstrate search and profile functionality.",
    features: ["Outdoor exercise area", "Daily routine", "Sample profile"],
    priceFrom: 24,
    sample: true
  },
  {
    slug: "sample-cat-boarding-birmingham",
    name: "Example Cat Stay",
    town: "Birmingham",
    county: "West Midlands",
    postcodeArea: "B",
    petTypes: ["Cats"],
    service: "Cattery",
    description: "A fictional listing for testing the PawStay discovery experience.",
    features: ["Quiet environment", "Cat-focused care", "Sample profile"],
    priceFrom: 19,
    sample: true
  },
  {
    slug: "sample-home-boarding-nottingham",
    name: "Example Home Boarding",
    town: "Nottingham",
    county: "Nottinghamshire",
    postcodeArea: "NG",
    petTypes: ["Dogs", "Other pets"],
    service: "Home boarding",
    description: "A sample home boarding profile to help preview location-based results.",
    features: ["Home setting", "Enquiry first", "Sample profile"],
    priceFrom: 26,
    sample: true
  }
];

export function getProvider(slug: string) {
  return providers.find((provider) => provider.slug === slug);
}

export function searchProviders(filters: {
  location?: string;
  pet?: string;
  service?: string;
  sort?: string;
}) {
  const location = filters.location?.trim().toLowerCase() ?? "";
  const pet = filters.pet?.trim().toLowerCase() ?? "";
  const service = filters.service?.trim().toLowerCase() ?? "";

  const results = providers.filter((provider) => {
    const matchesLocation =
      !location ||
      provider.town.toLowerCase().includes(location) ||
      provider.county.toLowerCase().includes(location) ||
      provider.postcodeArea.toLowerCase().includes(location);
    const matchesPet =
      !pet ||
      pet === "all" ||
      provider.petTypes.some((type) => type.toLowerCase() === pet);
    const matchesService =
      !service ||
      service === "all" ||
      provider.service.toLowerCase() === service;
    return matchesLocation && matchesPet && matchesService;
  });

  if (filters.sort === "price-low") {
    results.sort((a, b) => (a.priceFrom ?? Infinity) - (b.priceFrom ?? Infinity));
  } else if (filters.sort === "price-high") {
    results.sort((a, b) => (b.priceFrom ?? -Infinity) - (a.priceFrom ?? -Infinity));
  } else {
    results.sort((a, b) => a.town.localeCompare(b.town));
  }

  return results;
}


const DRAFT_PHOTO_MARKER = "/storage/v1/object/authenticated/provider-photos-drafts/";

export async function resolveProviderPhotoUrls(
  supabase: NonNullable<Awaited<ReturnType<typeof createSupabaseServerClient>>>,
  urls: string[]
): Promise<string[]> {
  const uniqueReferences = [...new Set(urls.filter((url) => url.includes(DRAFT_PHOTO_MARKER)))];
  if (!uniqueReferences.length) return urls;

  const referenceToPath = new Map<string, string>();
  for (const url of uniqueReferences) {
    try {
      const parsed = new URL(url);
      const index = parsed.pathname.indexOf(DRAFT_PHOTO_MARKER);
      if (index >= 0) referenceToPath.set(url, decodeURIComponent(parsed.pathname.slice(index + DRAFT_PHOTO_MARKER.length)));
    } catch {
      // Invalid or non-storage URLs are handled as empty previews below.
    }
  }

  const pathToSignedUrl = new Map<string, string>();
  const paths = [...new Set(referenceToPath.values())];
  for (let offset = 0; offset < paths.length; offset += 100) {
    const batch = paths.slice(offset, offset + 100);
    const { data, error } = await supabase.storage.from("provider-photos-drafts").createSignedUrls(batch, 3600);
    if (!error && data) {
      for (const item of data) {
        if (item.path && item.signedUrl) pathToSignedUrl.set(item.path, item.signedUrl);
      }
    }
  }

  return urls.map((url) => {
    if (!url.includes(DRAFT_PHOTO_MARKER)) return url;
    const path = referenceToPath.get(url);
    return path ? pathToSignedUrl.get(path) ?? "" : "";
  });
}

function mapDatabaseProvider(row: Record<string, unknown>): Provider {
  const services = Array.isArray(row.services) ? row.services : [];
  return {
    id: String(row.id),
    slug: String(row.slug),
    name: String(row.business_name),
    town: String(row.town),
    county: String(row.county),
    postcodeArea: String(row.postcode_area ?? ""),
    petTypes: Array.isArray(row.pet_types) ? row.pet_types as PetType[] : [],
    service: (services[0] as ServiceType) ?? "Home boarding",
    services: services as ServiceType[],
    description: String(row.description ?? ""),
    features: Array.isArray(row.amenities) ? row.amenities.map(String) : [],
    priceFrom: typeof row.price_from === "number" ? row.price_from : row.price_from ? Number(row.price_from) : null,
    sample: false,
    address: typeof row.public_address === "string" ? row.public_address : null,
    fullPostcode: typeof row.full_postcode === "string" ? row.full_postcode : null,
    phone: typeof row.phone === "string" ? row.phone : null,
    email: typeof row.contact_email === "string" ? row.contact_email : null,
    website: typeof row.website_url === "string" ? row.website_url : null,
    licenceNumber: typeof row.licence_number === "string" ? row.licence_number : null,
    licensingCouncil: typeof row.licensing_council === "string" ? row.licensing_council : null,
    licenceCheckedAt: typeof row.licence_checked_at === "string" ? row.licence_checked_at : null,
    verificationStatus: row.verification_status === "verified" || row.verification_status === "rejected" || row.verification_status === "needs_review" ? row.verification_status : "pending",
    socialLinks: row.social_links && typeof row.social_links === "object" ? row.social_links as Record<string, string> : {}
  };
}

export async function getDirectoryProviders(filters: ProviderFilters = {}): Promise<Provider[]> {
  const supabase = await createSupabaseServerClient();

  if (supabase) {
    let query = supabase
      .from("provider_listings")
      .select("id,slug,business_name,description,town,county,postcode_area,full_postcode,public_address,pet_types,services,amenities,price_from")
      .eq("status", "published")
      .eq("is_verified", true)
      .eq("verification_status", "verified");

    const location = filters.location?.trim().replace(/[%,_()"]/g, "") ?? "";
    if (location) {
      query = query.or(`town.ilike.%${location}%,county.ilike.%${location}%,postcode_area.ilike.%${location}%,full_postcode.ilike.%${location}%,public_address.ilike.%${location}%`);
    }
    if (filters.pet && filters.pet !== "all") {
      const pet = filters.pet.toLowerCase() === "other pets" ? "Other pets" : filters.pet[0].toUpperCase() + filters.pet.slice(1);
      query = query.contains("pet_types", [pet]);
    }
    if (filters.service && filters.service !== "all") {
      const service = filters.service.toLowerCase().replace(/\b\w/g, (letter) => letter.toUpperCase());
      query = query.contains("services", [service]);
    }

    const { data, error } = await query;
    if (!error && data) {
      const liveProviders = data.map((row) => mapDatabaseProvider(row as Record<string, unknown>));
      if (filters.sort === "price-low") liveProviders.sort((a, b) => (a.priceFrom ?? Infinity) - (b.priceFrom ?? Infinity));
      else if (filters.sort === "price-high") liveProviders.sort((a, b) => (b.priceFrom ?? -Infinity) - (a.priceFrom ?? -Infinity));
      else liveProviders.sort((a, b) => a.town.localeCompare(b.town));
      return liveProviders;
    }
  }

  const location = filters.location?.trim().toLowerCase() ?? "";
  const pet = filters.pet?.trim().toLowerCase() ?? "";
  const service = filters.service?.trim().toLowerCase() ?? "";
  const results = providers.filter((provider) => {
    const matchesLocation = !location || provider.town.toLowerCase().includes(location) ||
      provider.county.toLowerCase().includes(location) || provider.postcodeArea.toLowerCase().includes(location);
    const matchesPet = !pet || pet === "all" || provider.petTypes.some((type) => type.toLowerCase() === pet);
    const matchesService = !service || service === "all" || provider.service.toLowerCase() === service;
    return matchesLocation && matchesPet && matchesService;
  });
  if (filters.sort === "price-low") results.sort((a, b) => (a.priceFrom ?? Infinity) - (b.priceFrom ?? Infinity));
  else if (filters.sort === "price-high") results.sort((a, b) => (b.priceFrom ?? -Infinity) - (a.priceFrom ?? -Infinity));
  else results.sort((a, b) => a.town.localeCompare(b.town));
  return results;
}

export async function getDirectoryProvider(slug: string): Promise<Provider | undefined> {
  if (process.env.VERCEL_ENV === "preview") {
    const demo = previewDemoListings.find((provider) => provider.slug === slug);
    if (demo) return demo;
  }
  const supabase = await createSupabaseServerClient();
  if (supabase) {
    const { data, error } = await supabase
      .from("provider_listings")
      .select("id,slug,business_name,description,town,county,postcode_area,full_postcode,public_address,phone,contact_email,website_url,pet_types,services,amenities,price_from,licence_number,licensing_council,licence_checked_at,verification_status,is_verified,photo_url,social_links")
      .eq("slug", slug)
      .eq("status", "published")
      .eq("is_verified", true)
      .eq("verification_status", "verified")
      .maybeSingle();
    if (!error && data) {
      const provider = mapDatabaseProvider(data as Record<string, unknown>);
      const { data: hasPaidWebsite } = await supabase.rpc("listing_has_active_paid_plan", { p_listing_id: data.id });
      if (!hasPaidWebsite) provider.website = null;
      const { data: photos } = await supabase.from("provider_listing_photos")
        .select("id,photo_url,alt_text").eq("listing_id", data.id).order("sort_order");
      const photoRecords = [
        ...(typeof data.photo_url === "string" ? [{ id: "cover", photo_url: data.photo_url, alt_text: provider.name }] : []),
        ...((photos ?? []).map((photo) => ({ id: photo.id, photo_url: photo.photo_url, alt_text: photo.alt_text || provider.name }))),
      ];
      const resolvedPhotoUrls = await resolveProviderPhotoUrls(supabase, photoRecords.map((photo) => photo.photo_url));
      provider.photos = photoRecords.map((photo, index) => ({
        id: photo.id,
        url: resolvedPhotoUrls[index],
        alt: photo.alt_text,
      })).filter((photo) => Boolean(photo.url));
      return provider;
    }
  }
  return getProvider(slug);
}
