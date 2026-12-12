import Link from "next/link";
import { redirect } from "next/navigation";
import { ArrowLeft, BadgeCheck, Banknote, CheckCircle2, Clock3, CreditCard, PawPrint, ShieldCheck, XCircle } from "lucide-react";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { reviewManualPayment } from "./actions";

export const metadata = { title: "Payments | PawStay Admin", robots: { index: false, follow: false } };

type Payment = {
  id:string; provider_id:string; invoice_id:string; amount_pence:number; currency:string;
  method:string; status:string; transaction_reference:string|null; proof_url:string|null;
  submitted_at:string; paid_at:string|null; review_notes:string;
  invoices:{invoice_number:string;plan_name_snapshot:string;listing_id:string;provider_listings:{business_name:string;town:string;county:string}|null}|null;
};

export default async function AdminPaymentsPage({searchParams}:{searchParams:Promise<{status?:string;updated?:string;error?:string}>}) {
  const params=await searchParams;
  const supabase=await createSupabaseServerClient(); if(!supabase) redirect("/admin/login");
  const {data:{user}}=await supabase.auth.getUser(); if(!user) redirect("/admin/login");
  if(user.app_metadata?.role!=="admin") redirect("/");
  const [{data,error},{data:metricsData,error:metricsError}]=await Promise.all([
    supabase.from("payments").select("id,provider_id,invoice_id,amount_pence,currency,method,status,transaction_reference,proof_url,submitted_at,paid_at,review_notes,invoices(invoice_number,plan_name_snapshot,listing_id,provider_listings(business_name,town,county))").order("submitted_at",{ascending:false}).limit(100),
    supabase.rpc("admin_billing_metrics")
  ]);
  const payments=(data??[]) as unknown as Payment[];
  const metrics=(metricsData??{}) as Record<string,number>;
  const status=["all","pending","successful","failed","refunded"].includes(params.status??"")?params.status??"all":"all";
  const filtered=payments.filter(p=>(status==="all"||p.status===status));
  const money=(pence:number)=>`£${(pence/100).toLocaleString("en-GB",{minimumFractionDigits:2,maximumFractionDigits:2})}`;

  return <main className="dashboard-page admin-page">
    <header className="directory-header"><Link className="brand" href="/"><span className="brand-mark"><PawPrint size={19}/></span><span>pawstay<span className="brand-period">.</span></span></Link><div className="admin-header-actions"><Link href="/admin" className="back-home"><ArrowLeft size={14}/> Admin overview</Link><span className="billing-admin-user"><ShieldCheck size={13}/> {user.email}</span></div></header>
    <div className="dashboard-wrap admin-wrap">
      <div className="dashboard-heading"><div><span className="eyebrow">FINANCE & BILLING</span><h1>Payment <em>management.</em></h1><p>Review manual transfers, reconcile invoices and activate subscriptions only after verification.</p></div><div className="dashboard-user"><span>Payment gateway</span><b>Manual bank transfer</b><small><ShieldCheck size={13}/> Automated checkout disabled</small></div></div>
      {params.updated==="1"&&<div className="dashboard-alert success"><CheckCircle2 size={15}/> Payment decision saved and subscription state updated.</div>}
      {params.error&&<div className="dashboard-alert"><XCircle size={15}/> {params.error==="review"?"Add review notes and select a valid decision.":"The payment could not be reviewed. Refresh and check its current status."}</div>}
      {(error||metricsError)&&<div className="dashboard-alert">Some billing data could not be loaded. Check billing table permissions and migrations.</div>}
      <section className="admin-stat-grid billing-metric-grid">
        <article className="admin-stat-card"><span className="admin-stat-icon verified"><Banknote size={18}/></span><span className="admin-stat-label">All-time revenue</span><strong>{money(metrics.total_revenue_pence??0)}</strong><small>Verified successful payments</small></article>
        <article className="admin-stat-card"><span className="admin-stat-icon"><CreditCard size={18}/></span><span className="admin-stat-label">Today&apos;s revenue</span><strong>{money(metrics.today_revenue_pence??0)}</strong><small>Verified today</small></article>
        <article className="admin-stat-card"><span className="admin-stat-icon pending"><Clock3 size={18}/></span><span className="admin-stat-label">This month&apos;s revenue</span><strong>{money(metrics.month_revenue_pence??0)}</strong><small>Verified this month</small></article>
        <article className="admin-stat-card"><span className="admin-stat-icon suspended"><Clock3 size={18}/></span><span className="admin-stat-label">Pending payments</span><strong>{metrics.pending_payments??0}</strong><small>Awaiting transaction checks</small></article>
      </section>
      <section className="dashboard-section">
        <div className="dashboard-section-title"><div><span className="eyebrow">PAYMENT REGISTER</span><h2>Transactions</h2></div><div className="billing-admin-links"><Link href="/admin/subscriptions">Subscriptions</Link><Link href="/admin/plans">Manage plans</Link><Link href="/admin/payments/settings">Payment instructions</Link><span className="dashboard-count">{filtered.length} shown · {metrics.total_payments??0} total</span></div></div>
        <form className="admin-filter-bar" action="/admin/payments" method="get"><label className="admin-status-filter"><select name="status" defaultValue={status}><option value="all">All statuses</option><option value="pending">Pending</option><option value="successful">Successful</option><option value="failed">Failed</option><option value="refunded">Refunded</option></select></label><button className="admin-filter-submit">Filter payments</button></form>
        {filtered.length? <div className="billing-payment-list">{filtered.map(payment=><article className="billing-payment-card" key={payment.id}>
          <div className="billing-payment-card-head"><div><span className="eyebrow">{payment.method.toUpperCase()} · {new Date(payment.submitted_at).toLocaleString("en-GB")}</span><h3>{payment.invoices?.invoice_number??"Invoice unavailable"}</h3><p>{payment.invoices?.provider_listings?.business_name??"Business unavailable"} · {payment.invoices?.provider_listings?.town??"—"}, {payment.invoices?.provider_listings?.county??"—"}</p></div><em className={`billing-status ${payment.status}`}>{payment.status}</em></div>
          <div className="billing-payment-meta"><span><small>Amount</small><b>{money(payment.amount_pence)}</b></span><span><small>Plan</small><b>{payment.invoices?.plan_name_snapshot??"—"}</b></span><span><small>Transaction reference</small><b>{payment.transaction_reference??"—"}</b></span><span><small>Provider ID</small><b>{payment.provider_id.slice(0,8)}…</b></span></div>
          {payment.proof_url&&<a className="billing-proof-link" href={payment.proof_url} target="_blank" rel="noreferrer">Open submitted proof link</a>}
          {payment.status==="pending"&&<form action={reviewManualPayment} className="billing-review-form">
            <input type="hidden" name="payment_id" value={payment.id}/>
            <label>Decision<select name="decision" defaultValue="approve"><option value="approve">Approve verified transfer</option><option value="reject">Reject payment</option></select></label>
            <label>Internal review notes<textarea name="review_notes" required minLength={10} maxLength={3000} rows={2} placeholder="Record how the real bank transaction was checked."/></label>
            <p>Approval marks the invoice paid and activates the linked subscription in one database transaction. Do not approve based only on an uploaded proof image.</p>
            <button type="submit" className="admin-approve"><BadgeCheck size={15}/> Save payment decision</button>
          </form>}
          {payment.review_notes&&payment.status!=="pending"&&<p className="billing-review-note">Review note: {payment.review_notes}</p>}
        </article>)}</div>:<div className="dashboard-empty"><div><CreditCard size={22}/></div><h3>No payments found</h3><p>Submitted manual payments will appear here for administrator verification. No transactions are fabricated.</p></div>}
      </section>
      <p className="billing-footnote">Financial totals are calculated from successful payment records only. The list displays the latest 100 transactions.</p>
    </div>
  </main>;
}
