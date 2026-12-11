import Link from "next/link";
import { ArrowLeft, ArrowUpRight, MapPin, PawPrint, Search, SlidersHorizontal } from "lucide-react";
import DirectoryExplorer from "@/app/components/directory-explorer";

type SearchParams = Promise<{
  location?: string;
  pet?: string;
  service?: string;
  sort?: string;
}>;

export const metadata = {
  title: "Search pet boarding",
  description: "Explore pet boarding directory results by location, pet type and service.",
  alternates: { canonical: "/search" },
  openGraph: {
    type: "website",
    url: "https://england-pet-boarding-directory.vercel.app/search",
    title: "Search pet boarding | PawStay",
    description: "Explore pet boarding directory results by location, pet type and service."
  },
  twitter: {
    card: "summary",
    title: "Search pet boarding | PawStay",
    description: "Explore pet boarding directory results by location, pet type and service."
  },
  robots: {
    index: false,
    follow: true
  }
};

export default async function SearchPage({
  searchParams
}: {
  searchParams: SearchParams;
}) {
  const params = await searchParams;
  const location = params.location ?? "";
  const pet = params.pet?.toLowerCase() ?? "all";
  const service = params.service ?? "all";
  const sort = params.sort ?? "recommended";

  return (
    <main className="directory-page">
      <header className="directory-header">
        <Link className="brand" href="/"><span className="brand-mark"><PawPrint size={19} /></span><span>pawstay<span className="brand-period">.</span></span></Link>
        <Link href="/" className="back-home"><ArrowLeft size={15} /> Back to home</Link>
      </header>

      <section className="directory-intro">
        <div className="eyebrow">DISCOVER PET BOARDING</div>
        <h1>Find their next<br /><em>happy stay.</em></h1>
        <p>Explore the directory preview. Search by area, pet type and boarding service.</p>
        <form className="directory-search" action="/search">
          <label><span>LOCATION</span><input name="location" defaultValue={location} placeholder="Town, city or postcode" /></label>
          <label><span>PET TYPE</span><select name="pet" defaultValue={pet}><option value="all">All pets</option><option value="dogs">Dogs</option><option value="cats">Cats</option><option value="other pets">Other pets</option></select></label>
          <label><span>BOARDING TYPE</span><select name="service" defaultValue={service}><option value="all">All services</option><option value="kennels">Kennels</option><option value="home boarding">Home boarding</option><option value="cattery">Cattery</option><option value="small pet boarding">Small pet boarding</option></select></label>
          <button type="submit"><Search size={17} /> Search</button>
        </form>
      </section>

      <DirectoryExplorer initialLocation={location} initialPet={pet} initialService={service} initialSort={sort} />
      <footer className="directory-footer"><Link className="brand" href="/"><span className="brand-mark"><PawPrint size={17} /></span><span>pawstay<span className="brand-period">.</span></span></Link><span>Directory preview · Sample data only</span></footer>
    </main>
  );
}