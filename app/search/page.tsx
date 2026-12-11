import Link from "next/link";
import { ArrowLeft, ArrowUpRight, MapPin, PawPrint, Search, SlidersHorizontal } from "lucide-react";
import { getDirectoryProviders } from "@/lib/providers";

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
  const results = await getDirectoryProviders({ location, pet, service, sort });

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

      <section className="results-section">
        <div className="results-heading">
          <div><span className="eyebrow">PAWSTAY DIRECTORY</span><h2>{results.length} preview {results.length === 1 ? "result" : "results"}</h2><p>{location ? `Showing matches for “${location}”` : "Explore sample listings across England."}</p></div>
          <form action="/search" className="sort-form">
            <input type="hidden" name="location" value={location} />
            <input type="hidden" name="pet" value={pet} />
            <input type="hidden" name="service" value={service} />
            <SlidersHorizontal size={15} /><label htmlFor="sort">Sort by</label>
            <select id="sort" name="sort" defaultValue={sort}>
              <option value="recommended">Recommended</option><option value="price-low">Price: low to high</option><option value="price-high">Price: high to low</option>
            </select>
            <button className="sort-apply" type="submit">Apply</button>
          </form>
        </div>

        <div className="preview-notice"><span>PREVIEW DATA</span> Only administrator-approved providers appear here when Supabase is connected. If you are seeing sample listings, the database is not configured yet.</div>

        {results.length ? (
          <div className="provider-grid">
            {results.map((provider) => (
              <article className="provider-card" key={provider.slug}>
                <div className="provider-visual"><div className="provider-visual-mark"><PawPrint size={34} /></div><span>{provider.sample ? "EXAMPLE LISTING" : "VERIFIED DIRECTORY LISTING"}</span></div>
                <div className="provider-card-body">
                  <div className="provider-location"><MapPin size={13} /> {provider.town}, {provider.county}</div>
                  <h3>{provider.name}</h3>
                  <p>{provider.description}</p>
                  <div className="provider-tags">{provider.petTypes.map((type) => <span key={type}>{type}</span>)}<span>{provider.service}</span></div>
                  <div className="provider-card-footer"><span><small>{provider.sample ? "Example price from" : "Price from"}</small><b>£{provider.priceFrom}<small> / night</small></b></span><Link href={`/providers/${provider.slug}`}>View profile <ArrowUpRight size={15} /></Link></div>
                </div>
              </article>
            ))}
          </div>
        ) : (
          <div className="empty-results"><div><Search size={25} /></div><h3>No matching preview listings</h3><p>Try a broader location or remove one of the filters.</p><Link href="/search">Clear all filters <ArrowUpRight size={15} /></Link></div>
        )}
      </section>
      <footer className="directory-footer"><Link className="brand" href="/"><span className="brand-mark"><PawPrint size={17} /></span><span>pawstay<span className="brand-period">.</span></span></Link><span>Directory preview · Sample data only</span></footer>
    </main>
  );
}