import Link from "next/link";
import { redirect } from "next/navigation";
import { ArrowLeft, CreditCard, FileText, PawPrint, ShieldCheck } from "lucide-react";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { createBillingInvoice } from "@/app/billing/actions";

export const metadata = { title: "Billing | PawStay", robots: { index: false, follow: false } };

type Plan = { id: string; name: string; description: string; price_pence: number; currency: string; billing_period: string; duration_days: number; listing_limit: number; is_featured: boolean; benefits: string[] };
type Listing = { id: string; business_name: string; town: string; county: string };
type Invoice = { id: string; invoice_number: string; plan_name_snapshot: string; amount_pence: number; status: string; created_at: string; due_at: string };

export default async function BillingPage({ searchParams }: { searchParams: Promise<{ error?: string }> }) {
  const params = await searchParams;
  const supabase = await createSupabaseServerClient();
  if (!supabase) redirect("/auth");
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) redirect("/auth");

  const [{ data: listings }, { data: plans }, { data: invoices }, { data: methods }] = await Promise.all([
    supabase.from("provider_listings").select("id,business_name,town,county").eq("owner_id",user.id).order("created_at",{ascending:false}),
    supabase.from("plans").select("id,name,description,price_pence,currency,billing_period,duration_days,listing_limit,is_featured,benefits").eq("is_active",true).gt("price_pence",0).order("sort_order"),
    supabase.from("invoices").select("id,invoice_number,plan_name_snapshot,amount_pence,status,created_at,due_at").eq("provider_id",user.id).order("created_at",{ascending:false}).limit(20),
    supabase.from("payment_methods").select("manual_enabled,bank_name,account_name,sort_code,account_number,iban").eq("id",true).maybeSingle()
  ]);
  const businessList = (listings ?? []) as Listing[];
  const planList = (plans ?? []) as Plan[];
  const invoiceList = (invoices ?? []) as Invoice[];
  const manualReady = Boolean(methods?.manual_enabled && methods.bank_name && methods.account_name && ((methods.sort_code && methods.account_number) || methods.iban));

  return <main className="dashboard-page billing-page">
    <header className="directory-header"><Link className="brand" href="/"><span className="brand-mark"><PawPrint size={19}/></span><span>pawstay<span className="brand-period">.</span></span></Link><Link href="/dashboard" className="back-home"><ArrowLeft size={14}/> Provider dashboard</Link></header>
    <div className="dashboard-wrap">
      <div className="dashboard-heading"><div><span className="eyebrow">PROVIDER ACCOUNT</span><h1>Plans & <em>billing.</em></h1><p>Choose a plan, review your invoice and submit a bank transfer for manual verification.</p></div><div className="dashboard-user"><span>Signed in as</span><b>{user.email}</b><small><ShieldCheck size={13}/> Secure provider account</small></div></div>
      {params.error && <div className="dashboard-alert">{params.error==="selection"?"Choose a business and plan first.":params.error==="payment-config"?"PawStay has not configured its bank transfer details yet. Please contact support before making a payment.":params.error==="invoice"?"We could not create the invoice. Check that the plan and business are eligible.":"The billing request could not be completed. Please try again."}</div>}
      {!businessList.length ? <section className="dashboard-section"><div className="dashboard-empty"><div><FileText size={22}/></div><h3>Add a business listing first</h3><p>A subscription is linked to a specific PawStay business listing. Create your listing in the provider dashboard before choosing a plan.</p><Link href="/dashboard" className="billing-primary-link">Open provider dashboard</Link></div></section> : <>
        <section className="dashboard-section"><div className="dashboard-section-title"><div><span className="eyebrow">SUBSCRIPTION OPTIONS</span><h2>Choose your plan</h2></div><span className="dashboard-count">GBP · Manual payment</span></div>
          <div className="billing-plan-grid">{planList.map(plan=><article className={plan.is_featured?"billing-plan featured":"billing-plan"} key={plan.id}>
            {plan.is_featured && <span className="billing-plan-badge">FEATURED OPTION</span>}
            <h3>{plan.name}</h3><p>{plan.description}</p><strong>£{(plan.price_pence/100).toFixed(2)}<small> / {plan.billing_period==="year"?"year":plan.billing_period==="one_time"?"once":"month"}</small></strong>
            <ul>{(plan.benefits ?? []).map((benefit)=><li key={benefit}>{benefit}</li>)}</ul>
            <form action={createBillingInvoice} className="billing-plan-form">
              <label>Business listing<select name="listing_id" required defaultValue=""><option value="" disabled>Select a business</option>{businessList.map(item=><option key={item.id} value={item.id}>{item.business_name} — {item.town}</option>)}</select></label>
              <input type="hidden" name="plan_id" value={plan.id}/>
              <button type="submit" disabled={!manualReady}>Create invoice <CreditCard size={14}/></button>
            </form>
          </article>)}</div>
          <p className="billing-disclaimer">These are current PawStay configuration prices, not independently validated market prices. Your plan benefits apply only after an authorised administrator verifies the payment.</p>
        </section>
        <section className="dashboard-section"><div className="dashboard-section-title"><div><span className="eyebrow">ACCOUNT HISTORY</span><h2>Your invoices</h2></div><span className="dashboard-count">{invoiceList.length} recent</span></div>
          {invoiceList.length ? <div className="billing-invoice-list">{invoiceList.map(invoice=><Link key={invoice.id} href={`/dashboard/billing/invoices/${invoice.id}`} className="billing-invoice-row"><span><b>{invoice.invoice_number}</b><small>{invoice.plan_name_snapshot} · {new Date(invoice.created_at).toLocaleDateString("en-GB")}</small></span><strong>£{(invoice.amount_pence/100).toFixed(2)}</strong><em className={invoice.status}>{invoice.status}</em></Link>)}</div> : <p className="billing-muted">No invoices yet.</p>}
        </section>
      </>}
      <p className="billing-footnote">{manualReady ? "Manual bank transfer is configured. Automatic online checkout is not active." : "Manual bank transfer is not configured yet. PawStay must add valid bank details before invoices can be created."}</p>
    </div>
  </main>;
}
