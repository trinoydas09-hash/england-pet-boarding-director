export type PetType = "Dogs" | "Cats" | "Other pets";
export type ServiceType = "Kennels" | "Home boarding" | "Cattery" | "Small pet boarding";

export type Provider = {
  slug: string;
  name: string;
  town: string;
  county: string;
  postcodeArea: string;
  petTypes: PetType[];
  service: ServiceType;
  description: string;
  features: string[];
  priceFrom: number;
  sample: true;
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
    results.sort((a, b) => a.priceFrom - b.priceFrom);
  } else if (filters.sort === "price-high") {
    results.sort((a, b) => b.priceFrom - a.priceFrom);
  } else {
    results.sort((a, b) => a.town.localeCompare(b.town));
  }

  return results;
}