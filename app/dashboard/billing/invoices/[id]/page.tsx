import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { ArrowLeft, CheckCircle2, Clock3, FileText, PawPrint, ShieldCheck } from "lucide-react";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { submitManualPayment } from "@/app/billing/actions";

export const metadata = { title: "Invoice | PawStay", robots: { index: false, follow: false } };

type Invoice = { id:string; invoice_number:string; plan_name_snapshot:string; amount_pence:number; currency:string; status:string; due_at:string; created_at:string; payment_instructions_snapshot:Record<string,string> };

export default async function ProviderInvoicePage({ params, searchParams }: { params:Promise<{id:string}>; searchParams:Promise<{error?:string;submitted?:string}> }) {
  const {id}=await params; const query=await searchParams;
  const supabase=await createSupabaseServerClient(); if(!supabase) redirect("/auth");
  const {data:{user}}=await supabase.auth.getUser(); if(!user) redirect("/auth");
  const {data}=await supabase.from("invoices").select("id,invoice_number,plan_name_snapshot,amount_pence,currency,status,due_at,created_at,payment_instructions_snapshot").eq("id",id).eq("provider_id",user.id).maybeSingle();
  if(!data) notFound();
  const invoice=data as Invoice;
  const {data:payment}=await supabase.from("payments").select("id,status,transaction_reference,submitted_at,review_notes").eq("invoice_id",id).eq("provider_id",user.id).order("created_at",{ascending:false}).limit(1).maybeSingle();
  const info=invoice.payment_instructions_snapshot ?? {};
  const paid=invoice.status==="paid";
  const pending=payment?.status==="pending" || invoice.status==="pending";

  return <main className="dashboard-page billing-page">
    <header className="directory-header"><Link className="brand" href="/"><span className="brand-mark"><PawPrint size={19}/></span><span>pawstay<span className="brand-period">.</span></span></Link><Link href="/dashboard/billing" className="back-home"><ArrowLeft size={14}/> Billing</Link></header>
    <div className="dashboard-wrap billing-narrow">
      <div className="dashboard-heading"><div><span className="eyebrow">PAWSTAY INVOICE</span><h1>{invoice.invoice_number}</h1><p>{invoice.plan_name_snapshot} subscription invoice</p></div><span className={`billing-status ${invoice.status}`}>{invoice.status}</span></div>
      {query.submitted==="1" && <div className="dashboard-alert success"><CheckCircle2 size={15}/> Payment details submitted. Your subscription will remain pending until an administrator verifies the bank transaction.</div>}
      {query.error && <div className="dashboard-alert">{query.error==="proof"?"Payment proof must be a secure HTTPS link.":query.error==="reference"?"Enter a valid transaction reference.":"We could not submit this payment. Check the invoice status and try again."}</div>}
      <section className="dashboard-section invoice-summary"><div className="invoice-summary-top"><div><span className="eyebrow">AMOUNT DUE</span><strong>£{(invoice.amount_pence/100).toFixed(2)}</strong></div><div><span className="eyebrow">DUE DATE</span><b>{new Date(invoice.due_at).toLocaleDateString("en-GB")}</b></div></div><p>Issued {new Date(invoice.created_at).toLocaleDateString("en-GB")} · Currency GBP</p></section>
      {paid ? <section className="dashboard-section"><div className="billing-success"><CheckCircle2 size={24}/><h2>Payment verified</h2><p>Your subscription payment has been approved by PawStay.</p></div></section> : pending ? <section className="dashboard-section"><div className="billing-pending"><Clock3 size={24}/><h2>Payment under review</h2><p>Your transaction reference has been submitted. PawStay will activate the subscription only after the bank transaction is verified.</p>{payment?.transaction_reference && <small>Reference: {payment.transaction_reference}</small>}</div></section> : <section className="dashboard-section">
        <div className="dashboard-section-title"><div><span className="eyebrow">PHASE 1 · MANUAL TRANSFER</span><h2>Bank transfer instructions</h2></div><span className="dashboard-count"><ShieldCheck size={14}/> Admin verified</span></div>
        {info.bank_name || info.account_number || info.iban ? <div className="billing-bank-details">
          {info.bank_name && <p><span>Bank</span><b>{info.bank_name}</b></p>}
          {info.account_name && <p><span>Account name</span><b>{info.account_name}</b></p>}
          {info.sort_code && <p><span>Sort code</span><b>{info.sort_code}</b></p>}
          {info.account_number && <p><span>Account number</span><b>{info.account_number}</b></p>}
          {info.iban && <p><span>IBAN</span><b>{info.iban}</b></p>}
        </div> : <div className="dashboard-alert">Bank transfer details have not been configured yet. Please contact PawStay before sending any money.</div>}
        <p className="billing-instructions">{info.general_instructions || "Transfer the exact invoice amount and submit the transaction reference."} {info.payment_reference_instructions || `Use invoice ${invoice.invoice_number} as the payment reference.`}</p>
        <form action={submitManualPayment} className="listing-form billing-payment-form">
          <input type="hidden" name="invoice_id" value={invoice.id}/>
          <label>Bank transaction reference<input name="transaction_reference" required minLength={3} maxLength={160} placeholder="Enter the reference shown by your bank"/></label>
          <label>Payment proof URL (optional)<input name="proof_url" type="url" placeholder="https://… secure link to your receipt"/></label>
          <p className="billing-disclaimer">A receipt image or link is supporting evidence only. It does not activate your subscription; an administrator must verify the actual transaction.</p>
          <button className="auth-submit" type="submit">Submit payment for review</button>
        </form>
      </section>}
      <p className="billing-footnote"><FileText size={14}/> Keep your invoice number and transaction reference for your records.</p>
    </div>
  </main>;
}
