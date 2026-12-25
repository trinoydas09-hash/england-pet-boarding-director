import Link from "next/link";
import { ArrowLeft, Inbox, PawPrint, ShieldCheck } from "lucide-react";
import { requireAdminAal2 } from "@/lib/supabase/admin";
import { signOutProvider, updateContactMessageStatus } from "@/app/actions";

export const metadata = { title: "Contact inbox | PawStay Admin", robots: { index: false, follow: false } };

type ContactMessage = {
  id: string;
  name: string;
  email: string;
  category: string;
  subject: string;
  message: string;
  status: "new" | "in_progress" | "closed";
  created_at: string;
};

export default async function AdminMessagesPage({ searchParams }: { searchParams: Promise<{ updated?: string; error?: string }> }) {
  const params = await searchParams;
  const { supabase, user } = await requireAdminAal2();
  const { data, error } = await supabase.from("contact_messages")
    .select("id,name,email,category,subject,message,status,created_at")
    .order("created_at", { ascending: false })
    .limit(200);
  const messages = (data ?? []) as ContactMessage[];

  return (
    <main className="dashboard-page admin-page">
      <header className="directory-header">
        <Link className="brand" href="/"><span className="brand-mark"><PawPrint size={19}/></span><span>pawstay<span className="brand-period">.</span></span></Link>
        <div className="admin-header-actions">
          <Link href="/admin" className="back-home"><ArrowLeft size={14}/> Admin dashboard</Link>
          <Link href="/admin/businesses" className="back-home">Businesses</Link>
          <form action={signOutProvider}><button className="dashboard-signout">Sign out</button></form>
        </div>
      </header>
      <div className="dashboard-wrap admin-wrap">
        <div className="dashboard-heading">
          <div><span className="eyebrow">PAWSTAY SUPPORT</span><h1>Contact <em>inbox.</em></h1><p>Messages submitted through the public contact form. Only AAL2 administrators can view this inbox.</p></div>
          <div className="dashboard-user"><span>Signed in as administrator</span><b>{user.email}</b><small><ShieldCheck size={13}/> Trusted admin access</small></div>
        </div>
        {params.updated === "1" && <div className="dashboard-alert success">Message status updated.</div>}
        {params.error && <div className="dashboard-alert">Could not update this message. Please refresh and try again.</div>}
        {error && <div className="dashboard-alert">Could not load the contact inbox. Check the contact-message admin policy.</div>}
        <section className="dashboard-section">
          <div className="dashboard-section-title"><div><span className="eyebrow">INCOMING MESSAGES</span><h2>{messages.length} recent messages</h2></div><span className="dashboard-count"><Inbox size={15}/> New: {messages.filter((item) => item.status === "new").length}</span></div>
          {messages.length ? <div className="admin-review-list">
            {messages.map((item) => <article className="admin-review-card" key={item.id}>
              <div className="admin-review-top"><div><span className="provider-location">{item.category.replace("_", " ")} · {new Date(item.created_at).toLocaleString("en-GB")}</span><h3>{item.subject}</h3></div><span className={`listing-status ${item.status}`}>{item.status.replace("_", " ")}</span></div>
              <p>{item.message}</p>
              <div className="admin-listing-details"><span>{item.name}</span><a href={`mailto:${item.email}`}>{item.email}</a></div>
              <form action={updateContactMessageStatus} className="admin-filter-bar">
                <input type="hidden" name="message_id" value={item.id}/>
                <label className="admin-status-filter">Status<select name="status" defaultValue={item.status}><option value="new">New</option><option value="in_progress">In progress</option><option value="closed">Closed</option></select></label>
                <button type="submit" className="admin-filter-submit">Update status</button>
              </form>
            </article>)}
          </div> : <div className="dashboard-empty"><h3>No messages yet</h3><p>Messages submitted through /contact will appear here.</p></div>}
        </section>
      </div>
    </main>
  );
}
