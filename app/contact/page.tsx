import type { Metadata } from "next";
import Link from "next/link";
import { submitContactMessage } from "@/app/actions";

export const metadata: Metadata = {
  title: "Contact PawStay",
  description: "Contact the PawStay team about the England pet boarding directory, privacy or technical support.",
  alternates: { canonical: "/contact" },
  openGraph: {
    type: "website",
    url: "https://england-pet-boarding-directory.vercel.app/contact",
    title: "Contact PawStay | PawStay",
    description: "Contact the PawStay team about the England pet boarding directory, privacy or technical support."
  }
};

export default async function ContactPage({ searchParams }: { searchParams: Promise<{ sent?: string; error?: string }> }) {
  const query = await searchParams;
  return (
    <main className="simple-content-page">
      <div className="simple-content-inner">
        <Link className="simple-back-link" href="/">← Back to PawStay</Link>
        <p className="eyebrow">CONTACT</p>
        <h1>How can we help?</h1>
        <p className="simple-lead">Send the PawStay team a message. Please do not include passwords, payment details or unnecessary sensitive information.</p>
        {query.sent === "1" && <p className="directory-feedback success" role="status">Your message has been received. The PawStay team can review it in the secure admin inbox.</p>}
        {query.error && <p className="directory-feedback" role="alert">{query.error === "validation" ? "Please check the form fields and try again." : query.error === "limit" ? "You have reached the message limit. Please wait an hour before sending another message." : "We could not send your message right now. Please try again later."}</p>}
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
        <section>
          <h2>Send us a message</h2>
          <form action={submitContactMessage} className="profile-enquiry-form">
            <label>Your name<input name="name" required minLength={2} maxLength={120} autoComplete="name"/></label>
            <label>Email address<input name="email" type="email" required maxLength={254} autoComplete="email"/></label>
            <label>What is this about?
              <select name="category" defaultValue="general">
                <option value="general">General question</option>
                <option value="privacy">Privacy or personal information</option>
                <option value="listing">Business listing</option>
                <option value="technical">Technical issue</option>
              </select>
            </label>
            <label>Subject<input name="subject" required minLength={3} maxLength={160}/></label>
            <label>Message<textarea name="message" required minLength={10} maxLength={4000} rows={6} placeholder="How can we help?"/></label>
            <div aria-hidden="true" style={{ position: "absolute", width: "1px", height: "1px", padding: 0, margin: "-1px", overflow: "hidden", clip: "rect(0, 0, 0, 0)", whiteSpace: "nowrap", border: 0 }}>
              <label>Leave this field empty<input name="company_website" type="text" tabIndex={-1} autoComplete="off"/></label>
            </div>
            <button type="submit">Send message</button>
          </form>
          <p className="simple-note">Messages are stored securely for the PawStay team to review. This form does not currently send an automatic email reply.</p>
        </section>
      </div>
    </main>
  );
}
