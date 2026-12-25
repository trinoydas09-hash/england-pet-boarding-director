import type { Metadata } from "next";
import Link from "next/link";

export const metadata: Metadata = {
  title: "About PawStay",
  description: "Learn about PawStay, a directory designed to help people discover pet boarding options across England.",
  alternates: { canonical: "/about" },
  openGraph: {
    type: "website",
    url: "https://england-pet-boarding-directory.vercel.app/about",
    title: "About PawStay | PawStay",
    description: "Learn about PawStay, a directory designed to help people discover pet boarding options across England."
  }
};

export default function AboutPage() {
  return (
    <main className="simple-content-page">
      <div className="simple-content-inner">
        <Link className="simple-back-link" href="/">← Back to PawStay</Link>
        <p className="eyebrow">ABOUT PAWSTAY</p>
        <h1>A more thoughtful way to find pet care.</h1>
        <p className="simple-lead">PawStay is a directory designed to help pet owners discover boarding options and learn more about providers across England.</p>
        <section>
          <h2>What we do</h2>
          <p>We bring pet boarding information together in one place so visitors can explore services, locations and provider details before making an enquiry.</p>
        </section>
        <section>
          <h2>Our approach</h2>
          <p>Choosing someone to care for a pet is a personal decision. PawStay aims to make discovery clearer, while encouraging pet owners to contact providers directly, ask questions and make their own informed choice.</p>
        </section>
        <section>
          <h2>For boarding providers</h2>
          <p>Pet boarding businesses can learn about joining the directory through our business listing page.</p>
          <Link className="simple-primary-link" href="/for-businesses">List your business ↗</Link>
        </section>
        <p className="simple-note">PawStay is a discovery directory. A listing on PawStay should not be treated as a guarantee or endorsement of a provider’s services.</p>
      </div>
    </main>
  );
}
