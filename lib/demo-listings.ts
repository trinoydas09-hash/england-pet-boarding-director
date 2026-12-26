import type { Provider, PetType, ServiceType } from "@/lib/providers";

export type DemoMapListing = Provider & {
  id: string;
  latitude: number;
  longitude: number;
  amenities: string[];
  photoUrl: string;
};

const cityPoints: { city: string; county: string; postcodeArea: string; latitude: number; longitude: number; service: ServiceType; pets: PetType[] }[] = [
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
  { city: "Harrogate", county: "North Yorkshire", postcodeArea: "HG", latitude: 53.9921, longitude: -1.5418, service: "Home boarding", pets: ["Dogs"] },
  { city: "Scarborough", county: "North Yorkshire", postcodeArea: "YO", latitude: 54.2831, longitude: -0.3998, service: "Kennels", pets: ["Dogs"] },
  { city: "Whitby", county: "North Yorkshire", postcodeArea: "YO", latitude: 54.4858, longitude: -0.6206, service: "Cattery", pets: ["Cats"] },
  { city: "Halifax", county: "West Yorkshire", postcodeArea: "HX", latitude: 53.721, longitude: -1.857, service: "Cattery", pets: ["Cats"] },
  { city: "Barnsley", county: "South Yorkshire", postcodeArea: "S", latitude: 53.5526, longitude: -1.4797, service: "Kennels", pets: ["Dogs"] },
  { city: "Lincoln", county: "Lincolnshire", postcodeArea: "LN", latitude: 53.2307, longitude: -0.5406, service: "Home boarding", pets: ["Dogs","Cats"] },
  { city: "Grimsby", county: "Lincolnshire", postcodeArea: "DN", latitude: 53.5675, longitude: -0.0809, service: "Cattery", pets: ["Cats"] },
  { city: "Hull", county: "East Riding of Yorkshire", postcodeArea: "HU", latitude: 53.7457, longitude: -0.3367, service: "Kennels", pets: ["Dogs"] },
  { city: "Beverley", county: "East Riding of Yorkshire", postcodeArea: "HU", latitude: 53.842, longitude: -0.4321, service: "Home boarding", pets: ["Dogs","Cats"] },
  { city: "Carlisle", county: "Cumbria", postcodeArea: "CA", latitude: 54.8951, longitude: -2.9382, service: "Kennels", pets: ["Dogs"] },
  { city: "Lancaster", county: "Lancashire", postcodeArea: "LA", latitude: 54.0466, longitude: -2.8007, service: "Cattery", pets: ["Cats"] },
  { city: "Kendal", county: "Cumbria", postcodeArea: "LA", latitude: 54.3281, longitude: -2.7476, service: "Home boarding", pets: ["Dogs"] },
  { city: "Burnley", county: "Lancashire", postcodeArea: "BB", latitude: 53.789, longitude: -2.248, service: "Kennels", pets: ["Dogs"] },
  { city: "Rochdale", county: "Greater Manchester", postcodeArea: "OL", latitude: 53.6097, longitude: -2.1561, service: "Cattery", pets: ["Cats"] },
  { city: "Bury", county: "Greater Manchester", postcodeArea: "BL", latitude: 53.5933, longitude: -2.2966, service: "Home boarding", pets: ["Dogs","Cats"] },
  { city: "Stockport", county: "Greater Manchester", postcodeArea: "SK", latitude: 53.4106, longitude: -2.1575, service: "Kennels", pets: ["Dogs"] },
  { city: "Sale", county: "Greater Manchester", postcodeArea: "M", latitude: 53.424, longitude: -2.322, service: "Home boarding", pets: ["Dogs"] },
  { city: "Altrincham", county: "Greater Manchester", postcodeArea: "WA", latitude: 53.3875, longitude: -2.3489, service: "Cattery", pets: ["Cats"] },
  { city: "Macclesfield", county: "Cheshire", postcodeArea: "SK", latitude: 53.2587, longitude: -2.1228, service: "Kennels", pets: ["Dogs"] },
  { city: "Crewe", county: "Cheshire", postcodeArea: "CW", latitude: 53.099, longitude: -2.441, service: "Home boarding", pets: ["Dogs","Cats"] },
  { city: "Shrewsbury", county: "Shropshire", postcodeArea: "SY", latitude: 52.7073, longitude: -2.7553, service: "Kennels", pets: ["Dogs"] },
  { city: "Telford", county: "Shropshire", postcodeArea: "TF", latitude: 52.6766, longitude: -2.4493, service: "Cattery", pets: ["Cats"] },
  { city: "Hereford", county: "Herefordshire", postcodeArea: "HR", latitude: 52.0567, longitude: -2.716, service: "Home boarding", pets: ["Dogs"] },
  { city: "Kidderminster", county: "Worcestershire", postcodeArea: "DY", latitude: 52.3882, longitude: -2.2496, service: "Kennels", pets: ["Dogs"] },
  { city: "Redditch", county: "Worcestershire", postcodeArea: "B", latitude: 52.3065, longitude: -1.9457, service: "Cattery", pets: ["Cats"] },
  { city: "Nuneaton", county: "Warwickshire", postcodeArea: "CV", latitude: 52.523, longitude: -1.4652, service: "Home boarding", pets: ["Dogs","Cats"] },
  { city: "Rugby", county: "Warwickshire", postcodeArea: "CV", latitude: 52.3709, longitude: -1.265, service: "Kennels", pets: ["Dogs"] },
  { city: "Leamington Spa", county: "Warwickshire", postcodeArea: "CV", latitude: 52.2852, longitude: -1.5201, service: "Cattery", pets: ["Cats"] },
  { city: "Northampton", county: "Northamptonshire", postcodeArea: "NN", latitude: 52.2405, longitude: -0.9027, service: "Kennels", pets: ["Dogs"] },
  { city: "Bedford", county: "Bedfordshire", postcodeArea: "MK", latitude: 52.1357, longitude: -0.468, service: "Home boarding", pets: ["Dogs"] },
  { city: "Stevenage", county: "Hertfordshire", postcodeArea: "SG", latitude: 51.9038, longitude: -0.1966, service: "Cattery", pets: ["Cats"] },
  { city: "Hitchin", county: "Hertfordshire", postcodeArea: "SG", latitude: 51.9492, longitude: -0.2791, service: "Home boarding", pets: ["Dogs","Cats"] },
  { city: "Hemel Hempstead", county: "Hertfordshire", postcodeArea: "HP", latitude: 51.753, longitude: -0.472, service: "Kennels", pets: ["Dogs"] },
  { city: "Epsom", county: "Surrey", postcodeArea: "KT", latitude: 51.336, longitude: -0.2674, service: "Cattery", pets: ["Cats"] },
  { city: "Reigate", county: "Surrey", postcodeArea: "RH", latitude: 51.237, longitude: -0.205, service: "Home boarding", pets: ["Dogs"] },
  { city: "Basingstoke", county: "Hampshire", postcodeArea: "RG", latitude: 51.2665, longitude: -1.0924, service: "Kennels", pets: ["Dogs"] },
  { city: "Winchester", county: "Hampshire", postcodeArea: "SO", latitude: 51.0632, longitude: -1.308, service: "Cattery", pets: ["Cats"] },
  { city: "Andover", county: "Hampshire", postcodeArea: "SP", latitude: 51.2114, longitude: -1.4939, service: "Home boarding", pets: ["Dogs","Cats"] },
  { city: "Taunton", county: "Somerset", postcodeArea: "TA", latitude: 51.0153, longitude: -3.1068, service: "Kennels", pets: ["Dogs"] },
  { city: "Yeovil", county: "Somerset", postcodeArea: "BA", latitude: 50.9421, longitude: -2.6333, service: "Small pet boarding", pets: ["Other pets"] },
] as const;

const demoPhotoSets = {
  dogs: [
    "https://images.unsplash.com/photo-1552053831-71594a27632d?auto=format&fit=crop&w=1200&q=85",
    "https://images.unsplash.com/photo-1548199973-03cce0bbc87b?auto=format&fit=crop&w=1200&q=85",
    "https://images.unsplash.com/photo-1583337130417-3346a1be7dee?auto=format&fit=crop&w=1200&q=85",
  ],
  cats: [
    "https://images.unsplash.com/photo-1573865526739-10659fec78a5?auto=format&fit=crop&w=1200&q=85",
    "https://images.unsplash.com/photo-1514888286974-6c03e2ca1dba?auto=format&fit=crop&w=1200&q=85",
    "https://images.unsplash.com/photo-1495360010541-f48722b34f7d?auto=format&fit=crop&w=1200&q=85",
  ],
  other: [
    "https://images.unsplash.com/photo-1535241749838-299277b6305f?auto=format&fit=crop&w=1200&q=85",
    "https://images.unsplash.com/photo-1450778869180-41d0601e046e?auto=format&fit=crop&w=1200&q=85",
  ],
} as const;

const demoFeatureSets: Record<string, string[]> = {
  "Home boarding": ["Home-style setting", "Daily routine updates", "Meet-and-greet example", "Secure outdoor space (demo)", "Individual attention (demo)"],
  Kennels: ["Dedicated boarding spaces (demo)", "Outdoor exercise area (demo)", "Structured daily routine", "Feeding schedule notes", "Collection and drop-off info (demo)"],
  Cattery: ["Cat-focused quiet spaces (demo)", "Separate resting areas", "Feeding and care notes", "Daily update example", "Indoor enrichment (demo)"],
  "Small pet boarding": ["Small-pet accommodation example", "Species-specific care notes", "Feeding routine example", "Quiet indoor setting (demo)"],
};

const demoDescriptions = [
  "A fictional PawStay profile created to test how a detailed boarding listing appears in search and on the map. The example describes a calm, home-style stay with a clear daily routine.",
  "This sample profile demonstrates a boarding facility listing, including its service type, pet suitability, facilities and indicative nightly price. No real business is represented.",
  "A preview-only example for exploring pet boarding options by town. The information and facilities shown are illustrative placeholders for website testing.",
  "A fictional care profile designed to test listing details, photo galleries, map markers and search filters. Contact and licensing information are intentionally not supplied.",
];

export const previewDemoListings: DemoMapListing[] = cityPoints.map((point, index) => {
  const photoSet = point.pets.includes("Cats") && !point.pets.includes("Dogs")
    ? demoPhotoSets.cats
    : point.pets.includes("Other pets")
      ? demoPhotoSets.other
      : demoPhotoSets.dogs;
  const cover = photoSet[index % photoSet.length];
  const gallery = [cover, photoSet[(index + 1) % photoSet.length]];
  const features = demoFeatureSets[point.service] ?? ["Demo accommodation", "Care routine example", "Search and map testing"];
  return {
    id: `pawstay-demo-${index + 1}`,
    slug: `demo-${point.city.toLowerCase().replace(/[^a-z]+/g, "-")}-boarding`,
    name: `DEMO ${point.city} Pet Boarding`,
    town: point.city,
    county: point.county,
    postcodeArea: point.postcodeArea,
    petTypes: [...point.pets],
    service: point.service,
    services: [point.service],
    description: `${demoDescriptions[index % demoDescriptions.length]} Location example: ${point.city}, ${point.county}. This is not a real boarding business and all details are fictional.`,
    features: [...features, "Preview demo only", "No real booking or enquiries"],
    priceFrom: 18 + (index % 24),
    sample: true,
    verificationStatus: "pending",
    latitude: point.latitude,
    longitude: point.longitude,
    amenities: [...features],
    photoUrl: cover,
    photos: gallery.map((url, photoIndex) => ({
      id: `demo-${index + 1}-photo-${photoIndex + 1}`,
      url,
      alt: `Illustrative ${point.pets.join(" and ").toLowerCase()} boarding photo for the ${point.city} demo listing`,
    })),
  };
});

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
