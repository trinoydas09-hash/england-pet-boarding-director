import type { Metadata } from "next";
import Link from "next/link";

export const metadata: Metadata = {
  title: "Privacy Policy",
  description: "Read how PawStay handles information submitted through its pet boarding directory.",
  alternates: { canonical: "/privacy" },
  openGraph: {
    type: "website",
    url: "https://england-pet-boarding-directory.vercel.app/privacy",
    title: "Privacy Policy | PawStay",
    description: "Read how PawStay handles information submitted through its pet boarding directory."
  }
};

export default function PrivacyPage() {
  return (
    <main className="simple-content-page">
      <div className="simple-content-inner">
        <Link className="simple-back-link" href="/">← Back to PawStay</Link>
        <p className="eyebrow">YOUR INFORMATION</p>
        <h1>Privacy Policy</h1>
        <p className="simple-lead">This page explains, in general terms, how information may be handled when you use PawStay.</p>
        <p className="simple-note">Last updated: 20 December 2026. This is an initial website policy and should be reviewed and completed with the operator’s legal identity and contact details before the directory is opened widely to the public.</p>
        <section>
          <h2>Information you provide</h2>
          <p>Depending on how you use PawStay, you may submit information such as an account email, business and listing details, contact details, photographs, profile content or messages sent through an enquiry feature. Please do not submit information that is not needed for your enquiry or listing.</p>
        </section>
        <section>
          <h2>How information is used</h2>
          <p>Submitted information may be used to operate user accounts, create and manage provider listings, display published directory information, respond to enquiries, moderate content, maintain security and improve the service.</p>
        </section>
        <section>
          <h2>Public listing information</h2>
          <p>Information included in a published provider listing may be visible to visitors. Do not submit personal or confidential information for public display unless you are authorised to do so and understand that it may be viewed by others.</p>
        </section>
        <section>
          <h2>Service providers and sharing</h2>
          <p>PawStay uses third-party infrastructure to host and operate the website and its database. Information may be processed by those service providers where needed to provide the service, protect it or comply with legal obligations. PawStay does not offer visitor information for sale.</p>
        </section>
        <section>
          <h2>Security and retention</h2>
          <p>Reasonable technical and organisational measures are intended to protect information. No online service can guarantee absolute security. Information is kept for as long as needed for the purposes described above, account administration, dispute handling or legal requirements.</p>
        </section>
        <section>
          <h2>Your choices and questions</h2>
          <p>You should avoid submitting unnecessary sensitive information. If you have a privacy question or need to request a correction or deletion, use the relevant account or listing controls where available. A dedicated privacy contact channel will be published here once configured.</p>
        </section>
        <section>
          <h2>Changes to this policy</h2>
          <p>This policy may be updated as PawStay’s features and legal requirements develop. The updated date above will be changed when revisions are made.</p>
        </section>
      </div>
    </main>
  );
}
