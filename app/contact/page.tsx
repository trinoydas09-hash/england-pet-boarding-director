import type { Metadata } from "next";
import Link from "next/link";

export const metadata: Metadata = {
  title: "Contact PawStay",
  description: "Find the right place to get in touch with PawStay or learn how to list a pet boarding business.",
  alternates: { canonical: "/contact" },
  openGraph: {
    type: "website",
    url: "https://england-pet-boarding-directory.vercel.app/contact",
    title: "Contact PawStay | PawStay",
    description: "Find the right place to get in touch with PawStay or learn how to list a pet boarding business."
  }
};

export default function ContactPage() {
  return (
    <main className="simple-content-page">
      <div className="simple-content-inner">
        <Link className="simple-back-link" href="/">← Back to PawStay</Link>
        <p className="eyebrow">CONTACT</p>
        <h1>How can we help?</h1>
        <p className="simple-lead">Choose the route that best matches your question.</p>
        <section>
          <h2>Pet owners</h2>
          <p>If you are interested in a boarding service, open the provider’s profile and use the contact or enquiry details shown there. Ask the provider about availability, care arrangements and any requirements before making a decision.</p>
          <Link className="simple-primary-link" href="/search">Find boarding ↗</Link>
        </section>
        <section>
          <h2>Pet boarding businesses</h2>
          <p>If you run a boarding service and would like to be included in the directory, visit our business listing page for the next steps.</p>
          <Link className="simple-primary-link" href="/for-businesses">List your business ↗</Link>
        </section>
        <p className="simple-note">A general support email or contact form is not currently published. We will add a direct contact channel here when it is configured.</p>
      </div>
    </main>
  );
}
