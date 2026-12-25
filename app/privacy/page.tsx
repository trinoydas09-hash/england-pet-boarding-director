import type { Metadata } from "next";
import Link from "next/link";

export const metadata: Metadata = {
  title: "Privacy Policy",
  description: "How PawStay collects, uses, stores and protects information submitted through its England pet boarding directory.",
  alternates: { canonical: "/privacy" },
  openGraph: {
    type: "website",
    url: "https://england-pet-boarding-directory.vercel.app/privacy",
    title: "Privacy Policy | PawStay",
    description: "How PawStay collects, uses, stores and protects information submitted through its England pet boarding directory."
  }
};

export default function PrivacyPage() {
  return (
    <main className="simple-content-page">
      <div className="simple-content-inner">
        <Link className="simple-back-link" href="/">← Back to PawStay</Link>
        <p className="eyebrow">YOUR INFORMATION</p>
        <h1>Privacy Policy</h1>
        <p className="simple-lead">This policy explains what information PawStay handles when visitors, pet owners and boarding businesses use the directory.</p>
        <p className="simple-note">Last updated: 25 December 2026. Important: before public launch, PawStay’s operator must add its full legal name, registered or service address, and a dedicated privacy contact. Those details have not been supplied and are not invented here.</p>

        <section>
          <h2>1. Who is responsible for your information?</h2>
          <p>The data controller is the person or legal organisation operating PawStay. Its legal identity and contact address must be published here before the service is opened widely to the public. You can currently send a privacy request through the <Link href="/contact">PawStay contact form</Link> by choosing “Privacy or personal information”.</p>
        </section>
        <section>
          <h2>2. Information we collect</h2>
          <p>Depending on how you use the service, information may include:</p>
          <ul>
            <li>Account information, such as your email address and authentication details managed by the sign-in service.</li>
            <li>Business listing information, including business name, location, description, contact details, services, facilities, licence information and photographs.</li>
            <li>Enquiry information, including the sender’s name, email address, optional phone number and message.</li>
            <li>Contact-form information, including name, email address, message category, subject and message.</li>
            <li>Security and technical information needed to operate, protect and troubleshoot the website.</li>
          </ul>
          <p>Please do not submit passwords, payment-card details or information about another person unless you are authorised to provide it.</p>
        </section>
        <section>
          <h2>3. Why information is used</h2>
          <p>Information is used to create and manage accounts, receive and review business listings, display approved directory profiles, pass pet-owner enquiries to the relevant provider, respond to support and privacy requests, prevent spam or misuse, maintain security and meet legal obligations.</p>
          <p>Depending on the activity, the operator may need to rely on steps requested before entering a contract, legitimate interests, consent or a legal obligation. The operator must confirm and document the appropriate lawful basis for each processing activity before launch.</p>
        </section>
        <section>
          <h2>4. Information visible to the public</h2>
          <p>When a business listing is approved and published, its business profile details and approved photographs may be visible to anyone. Do not place private home addresses, personal contact details or confidential information in public listing fields unless you intend them to be displayed and are authorised to publish them.</p>
          <p>Draft listing photographs are stored in private storage while a listing is under review. Approved profile photographs are made available to visitors through time-limited image links. A published profile can be taken offline while an owner’s requested changes are reviewed.</p>
        </section>
        <section>
          <h2>5. Service providers and sharing</h2>
          <p>PawStay uses Supabase for database, authentication and file-storage functions, and Vercel for website hosting and delivery. These providers process information as needed to operate the service under their applicable terms and privacy documentation. The operator should publish the relevant processor terms and confirm the applicable data-processing agreements before launch.</p>
          <p>Information may also be disclosed where required by law, to protect users or the service, or as part of a lawful business transfer. PawStay does not provide personal information to third parties for their own direct marketing.</p>
        </section>
        <section>
          <h2>6. Cookies and similar technologies</h2>
          <p>Authentication and security features may use cookies or similar browser storage to keep a session working and protect account access. The website should not use non-essential analytics or advertising cookies without the required notice and consent. If additional tracking tools are introduced, this policy and the cookie controls must be updated first.</p>
        </section>
        <section>
          <h2>7. Retention and security</h2>
          <p>Information is retained only for as long as it is needed for the purpose for which it was collected, account administration, moderation, security, dispute handling or legal requirements. A formal retention schedule and deletion process must be confirmed by the operator before public launch; no fixed retention periods are currently published.</p>
          <p>Access controls, database policies and private storage are used to reduce unauthorised access. No internet service can guarantee absolute security. If you believe information has been exposed or misused, contact PawStay promptly.</p>
        </section>
        <section>
          <h2>8. Your privacy rights</h2>
          <p>Depending on the law that applies to you, you may be able to request access to your personal information, correction, deletion, restriction of processing, objection, data portability or withdrawal of consent. You may also have the right to complain to the UK Information Commissioner’s Office (ICO). Requests can be submitted through the <Link href="/contact">contact form</Link>; choose the privacy category and provide enough detail for the team to identify the request. Do not send identity documents unless they are reasonably necessary and requested through a secure process.</p>
        </section>
        <section>
          <h2>9. International processing</h2>
          <p>Our hosting and infrastructure providers may process information in locations outside the country where you live. The operator must confirm the actual processing locations and any required international transfer safeguards with its providers before public launch.</p>
        </section>
        <section>
          <h2>10. Children</h2>
          <p>PawStay is a business directory for adults arranging pet boarding services. Children should not create provider accounts or submit personal information through the service without an appropriate parent or guardian’s involvement.</p>
        </section>
        <section>
          <h2>11. Changes to this policy</h2>
          <p>This policy may be updated when the service, its providers or legal requirements change. The date at the top will be updated when a new version is published.</p>
        </section>
        <p className="simple-note">This is an operational privacy notice draft, not legal advice. The operator’s identity, contact details, lawful-basis assessment, processor agreements, retention schedule and international transfer arrangements must be verified before public launch.</p>
      </div>
    </main>
  );
}
