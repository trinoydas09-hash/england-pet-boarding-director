import type { Provider } from "@/lib/providers";

export type DemoMapListing = Provider & {
  id: string;
  latitude: number;
  longitude: number;
  amenities: string[];
  photoUrl: null;
};

const cityPoints = [
  { city: "London", county: "Greater London", postcodeArea: "E", latitude: 51.5074, longitude: -0.1278, service: "Home boarding", pets: ["Dogs"] },
  { city: "Manchester", county: "Greater Manchester", postcodeArea: "M", latitude: 53.4808, longitude: -2.2426, service: "Cattery", pets: ["Cats"] },
  { city: "Birmingham", county: "West Midlands", postcodeArea: "B", latitude: 52.4862, longitude: -1.8904, service: "Kennels", pets: ["Dogs"] },
  { city: "Liverpool", county: "Merseyside", postcodeArea: "L", latitude: 53.4084, longitude: -2.9916, service: "Cattery", pets: ["Cats"] },
  { city: "Leeds", county: "West Yorkshire", postcodeArea: "LS", latitude: 53.8008, longitude: -1.5491, service: "Kennels", pets: ["Dogs"] },
  { city: "Bristol", county: "Bristol", postcodeArea: "BS", latitude: 51.4545, longitude: -2.5879, service: "Home boarding", pets: ["Dogs"] },
  { city: "Nottingham", county: "Nottinghamshire", postcodeArea: "NG", latitude: 52.9548, longitude: -1.1581, service: "Small pet boarding", pets: ["Other pets"] },
  { city: "Newcastle", county: "Tyne and Wear", postcodeArea: "NE", latitude: 54.9783, longitude: -1.6178, service: "Kennels", pets: ["Dogs"] },
  { city: "Sheffield", county: "South Yorkshire", postcodeArea: "S", latitude: 53.3811, longitude: -1.4701, service: "Cattery", pets: ["Cats"] },
  { city: "Leicester", county: "Leicestershire", postcodeArea: "LE", latitude: 52.6369, longitude: -1.1398, service: "Home boarding", pets: ["Dogs", "Cats"] },
] as const;

export const previewDemoListings: DemoMapListing[] = cityPoints.map((point, index) => ({
  id: `pawstay-demo-${index + 1}`,
  slug: `demo-${point.city.toLowerCase().replace(/[^a-z]+/g, "-")}-boarding`,
  name: `DEMO ${point.city} Pet Boarding`,
  town: point.city,
  county: point.county,
  postcodeArea: point.postcodeArea,
  petTypes: [...point.pets],
  service: point.service,
  services: [point.service],
  description: `Fictional PawStay preview listing for testing location search, map markers and listing details in ${point.city}. This is not a real boarding business.`,
  features: ["Demo data only", "Map marker test", "Search and filter test"],
  priceFrom: 20 + index,
  sample: true,
  verificationStatus: "pending",
  latitude: point.latitude,
  longitude: point.longitude,
  amenities: ["Demo data only"],
  photoUrl: null,
}));

export function filterPreviewDemoListings(params: {
  location?: string; pet?: string; service?: string; facility?: string;
  licence?: string; minPrice?: number | null; maxPrice?: number | null;
}) {
  const location = (params.location ?? "").trim().toLowerCase();
  const pet = (params.pet ?? "").trim().toLowerCase();
  const service = (params.service ?? "").trim().toLowerCase();
  const facility = (params.facility ?? "").trim().toLowerCase();
  if (params.licence === "details" || params.licence === "reviewed") return [];
  return previewDemoListings.filter((item) =>
    (!location || [item.town, item.county, item.postcodeArea].some((value) => value.toLowerCase().includes(location))) &&
    (!pet || pet === "all" || item.petTypes.some((value) => value.toLowerCase() === pet)) &&
    (!service || service === "all" || (item.services ?? []).some((value) => value.toLowerCase() === service)) &&
    (!facility || item.features.some((value) => value.toLowerCase().includes(facility))) &&
    (params.minPrice == null || item.priceFrom !== null && item.priceFrom >= params.minPrice) &&
    (params.maxPrice == null || item.priceFrom !== null && item.priceFrom <= params.maxPrice)
  );
}
