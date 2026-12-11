import Link from "next/link";
import { ArrowLeft, PawPrint } from "lucide-react";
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
        <p>Explore verified pet boarding businesses across England. Search and browse by map area.</p>

      </section>

      <DirectoryExplorer initialLocation={location} initialPet={pet} initialService={service} initialSort={sort} />
      <footer className="directory-footer"><Link className="brand" href="/"><span className="brand-mark"><PawPrint size={17} /></span><span>pawstay<span className="brand-period">.</span></span></Link><span>Verified business listings · Map-ready locations only</span></footer>
    </main>
  );
}