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
  { city: "Oxford", county: "Oxfordshire", postcodeArea: "OX", latitude: 51.752, longitude: -1.2577, service: "Home boarding", pets: ["Dogs"] },
  { city: "Cambridge", county: "Cambridgeshire", postcodeArea: "CB", latitude: 52.2053, longitude: 0.1218, service: "Cattery", pets: ["Cats"] },
  { city: "York", county: "North Yorkshire", postcodeArea: "YO", latitude: 53.959, longitude: -1.0815, service: "Kennels", pets: ["Dogs"] },
  { city: "Bath", county: "Somerset", postcodeArea: "BA", latitude: 51.3758, longitude: -2.3599, service: "Home boarding", pets: ["Dogs","Cats"] },
  { city: "Exeter", county: "Devon", postcodeArea: "EX", latitude: 50.7184, longitude: -3.5339, service: "Kennels", pets: ["Dogs"] },
  { city: "Plymouth", county: "Devon", postcodeArea: "PL", latitude: 50.3755, longitude: -4.1427, service: "Cattery", pets: ["Cats"] },
  { city: "Southampton", county: "Hampshire", postcodeArea: "SO", latitude: 50.9097, longitude: -1.4044, service: "Home boarding", pets: ["Dogs"] },
  { city: "Portsmouth", county: "Hampshire", postcodeArea: "PO", latitude: 50.8198, longitude: -1.088, service: "Cattery", pets: ["Cats"] },
  { city: "Brighton", county: "East Sussex", postcodeArea: "BN", latitude: 50.8225, longitude: -0.1372, service: "Kennels", pets: ["Dogs"] },
  { city: "Eastbourne", county: "East Sussex", postcodeArea: "BN", latitude: 50.768, longitude: 0.2905, service: "Home boarding", pets: ["Dogs","Cats"] },
  { city: "Canterbury", county: "Kent", postcodeArea: "CT", latitude: 51.2802, longitude: 1.0789, service: "Cattery", pets: ["Cats"] },
  { city: "Maidstone", county: "Kent", postcodeArea: "ME", latitude: 51.2704, longitude: 0.5227, service: "Kennels", pets: ["Dogs"] },
  { city: "Chelmsford", county: "Essex", postcodeArea: "CM", latitude: 51.7356, longitude: 0.4685, service: "Home boarding", pets: ["Dogs"] },
  { city: "Colchester", county: "Essex", postcodeArea: "CO", latitude: 51.8959, longitude: 0.8919, service: "Cattery", pets: ["Cats"] },
  { city: "Ipswich", county: "Suffolk", postcodeArea: "IP", latitude: 52.0567, longitude: 1.1482, service: "Kennels", pets: ["Dogs"] },
  { city: "Norwich", county: "Norfolk", postcodeArea: "NR", latitude: 52.6309, longitude: 1.2974, service: "Home boarding", pets: ["Dogs","Cats"] },
  { city: "Peterborough", county: "Cambridgeshire", postcodeArea: "PE", latitude: 52.5695, longitude: -0.2405, service: "Small pet boarding", pets: ["Other pets"] },
  { city: "Milton Keynes", county: "Buckinghamshire", postcodeArea: "MK", latitude: 52.0406, longitude: -0.7594, service: "Kennels", pets: ["Dogs"] },
  { city: "Luton", county: "Bedfordshire", postcodeArea: "LU", latitude: 51.8787, longitude: -0.42, service: "Cattery", pets: ["Cats"] },
  { city: "Watford", county: "Hertfordshire", postcodeArea: "WD", latitude: 51.6565, longitude: -0.3903, service: "Home boarding", pets: ["Dogs"] },
  { city: "St Albans", county: "Hertfordshire", postcodeArea: "AL", latitude: 51.7527, longitude: -0.3394, service: "Cattery", pets: ["Cats"] },
  { city: "Guildford", county: "Surrey", postcodeArea: "GU", latitude: 51.2362, longitude: -0.5704, service: "Kennels", pets: ["Dogs"] },
  { city: "Woking", county: "Surrey", postcodeArea: "GU", latitude: 51.319, longitude: -0.5589, service: "Home boarding", pets: ["Dogs","Cats"] },
  { city: "Crawley", county: "West Sussex", postcodeArea: "RH", latitude: 51.1092, longitude: -0.1872, service: "Cattery", pets: ["Cats"] },
  { city: "Worthing", county: "West Sussex", postcodeArea: "BN", latitude: 50.8179, longitude: -0.3729, service: "Kennels", pets: ["Dogs"] },
  { city: "Bournemouth", county: "Dorset", postcodeArea: "BH", latitude: 50.7192, longitude: -1.8808, service: "Home boarding", pets: ["Dogs"] },
  { city: "Poole", county: "Dorset", postcodeArea: "BH", latitude: 50.7151, longitude: -1.9872, service: "Cattery", pets: ["Cats"] },
  { city: "Swindon", county: "Wiltshire", postcodeArea: "SN", latitude: 51.5558, longitude: -1.7797, service: "Kennels", pets: ["Dogs"] },
  { city: "Gloucester", county: "Gloucestershire", postcodeArea: "GL", latitude: 51.8642, longitude: -2.2382, service: "Home boarding", pets: ["Dogs","Cats"] },
  { city: "Cheltenham", county: "Gloucestershire", postcodeArea: "GL", latitude: 51.8994, longitude: -2.0783, service: "Cattery", pets: ["Cats"] },
  { city: "Worcester", county: "Worcestershire", postcodeArea: "WR", latitude: 52.1936, longitude: -2.2216, service: "Kennels", pets: ["Dogs"] },
  { city: "Coventry", county: "West Midlands", postcodeArea: "CV", latitude: 52.4068, longitude: -1.5197, service: "Home boarding", pets: ["Dogs"] },
  { city: "Wolverhampton", county: "West Midlands", postcodeArea: "WV", latitude: 52.5862, longitude: -2.1288, service: "Cattery", pets: ["Cats"] },
  { city: "Derby", county: "Derbyshire", postcodeArea: "DE", latitude: 52.9225, longitude: -1.4746, service: "Kennels", pets: ["Dogs"] },
  { city: "Stoke-on-Trent", county: "Staffordshire", postcodeArea: "ST", latitude: 53.0027, longitude: -2.1794, service: "Home boarding", pets: ["Dogs","Cats"] },
  { city: "Warrington", county: "Cheshire", postcodeArea: "WA", latitude: 53.39, longitude: -2.597, service: "Cattery", pets: ["Cats"] },
  { city: "Chester", county: "Cheshire", postcodeArea: "CH", latitude: 53.193, longitude: -2.8931, service: "Kennels", pets: ["Dogs"] },
  { city: "Preston", county: "Lancashire", postcodeArea: "PR", latitude: 53.7632, longitude: -2.7031, service: "Home boarding", pets: ["Dogs"] },
  { city: "Blackpool", county: "Lancashire", postcodeArea: "FY", latitude: 53.8175, longitude: -3.0357, service: "Cattery", pets: ["Cats"] },
  { city: "Bolton", county: "Greater Manchester", postcodeArea: "BL", latitude: 53.5769, longitude: -2.4282, service: "Kennels", pets: ["Dogs"] },
  { city: "Oldham", county: "Greater Manchester", postcodeArea: "OL", latitude: 53.5409, longitude: -2.1114, service: "Home boarding", pets: ["Dogs","Cats"] },
  { city: "Huddersfield", county: "West Yorkshire", postcodeArea: "HD", latitude: 53.6458, longitude: -1.785, service: "Cattery", pets: ["Cats"] },
  { city: "Bradford", county: "West Yorkshire", postcodeArea: "BD", latitude: 53.795, longitude: -1.7594, service: "Kennels", pets: ["Dogs"] },
  { city: "Wakefield", county: "West Yorkshire", postcodeArea: "WF", latitude: 53.6833, longitude: -1.5059, service: "Home boarding", pets: ["Dogs"] },
  { city: "Doncaster", county: "South Yorkshire", postcodeArea: "DN", latitude: 53.5228, longitude: -1.1285, service: "Cattery", pets: ["Cats"] },
  { city: "Rotherham", county: "South Yorkshire", postcodeArea: "S", latitude: 53.4326, longitude: -1.3635, service: "Kennels", pets: ["Dogs"] },
  { city: "Durham", county: "County Durham", postcodeArea: "DH", latitude: 54.7761, longitude: -1.5733, service: "Home boarding", pets: ["Dogs","Cats"] },
  { city: "Sunderland", county: "Tyne and Wear", postcodeArea: "SR", latitude: 54.9069, longitude: -1.3838, service: "Cattery", pets: ["Cats"] },
  { city: "Middlesbrough", county: "North Yorkshire", postcodeArea: "TS", latitude: 54.5742, longitude: -1.235, service: "Kennels", pets: ["Dogs"] },
  { city: "Blackburn", county: "Lancashire", postcodeArea: "BB", latitude: 53.7486, longitude: -2.4875, service: "Small pet boarding", pets: ["Other pets"] },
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
