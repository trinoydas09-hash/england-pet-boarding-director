import Link from "next/link";
import { redirect } from "next/navigation";
import { ArrowLeft, Landmark, PawPrint, Save, ShieldCheck } from "lucide-react";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { savePaymentInstructions } from "./actions";

export const metadata={title:"Manual payment settings | PawStay Admin",robots:{index:false,follow:false}};
type Settings={manual_enabled:boolean;bank_name:string|null;account_name:string|null;sort_code:string|null;account_number:string|null;iban:string|null;payment_reference_instructions:string;general_instructions:string};
export default async function PaymentSettingsPage({searchParams}:{searchParams:Promise<{updated?:string;error?:string}>}) {
 const params=await searchParams; const supabase=await createSupabaseServerClient(); if(!supabase) redirect("/admin/login");
 const {data:{user}}=await supabase.auth.getUser(); if(!user) redirect("/admin/login"); if(user.app_metadata?.role!=="admin") redirect("/");
 const {data}=await supabase.from("payment_methods").select("manual_enabled,bank_name,account_name,sort_code,account_number,iban,payment_reference_instructions,general_instructions").eq("id",true).maybeSingle();
 const settings=(data??{}) as Settings;
 return <main className="dashboard-page admin-page"><header className="directory-header"><Link className="brand" href="/"><span className="brand-mark"><PawPrint size={19}/></span><span>pawstay<span className="brand-period">.</span></span></Link><Link href="/admin/payments" className="back-home"><ArrowLeft size={14}/> Payment management</Link></header>
 <div className="dashboard-wrap admin-wrap"><div className="dashboard-heading"><div><span className="eyebrow">MANUAL TRANSFER CONFIGURATION</span><h1>Payment <em>instructions.</em></h1><p>These details are copied into each new invoice. Existing invoices keep their original instructions.</p></div><div className="dashboard-user"><span>Admin access</span><b>{user.email}</b><small><ShieldCheck size={13}/> Trusted administrator</small></div></div>
 {params.updated==="1"&&<div className="dashboard-alert success">Manual payment settings saved.</div>}
 {params.error&&<div className="dashboard-alert">{params.error==="sort-code"?"Enter a valid UK sort code.":params.error==="account-number"?"Enter a valid bank account number.":params.error==="iban"?"Enter a valid IBAN format.":"To enable manual payments, enter the bank name, account holder and a complete UK account (sort code + account number) or IBAN."}</div>}
 <section className="dashboard-section"><div className="dashboard-section-title"><div><span className="eyebrow">PHASE 1 · BANK TRANSFER</span><h2>Provider-facing instructions</h2></div><Landmark size={20}/></div>
 <form action={savePaymentInstructions} className="listing-form admin-payment-settings-form">
 <label className="admin-toggle-setting"><input type="checkbox" name="manual_enabled" defaultChecked={settings.manual_enabled??true}/> Enable manual bank transfer payments</label>
 <div className="listing-form-row"><label>Bank name<input name="bank_name" maxLength={120} defaultValue={settings.bank_name??""}/></label><label>Account holder name<input name="account_name" maxLength={120} defaultValue={settings.account_name??""}/></label></div>
 <div className="listing-form-row"><label>Sort code<input name="sort_code" maxLength={20} defaultValue={settings.sort_code??""}/></label><label>Account number<input name="account_number" maxLength={40} defaultValue={settings.account_number??""}/></label></div>
 <label>IBAN (optional)<input name="iban" maxLength={80} defaultValue={settings.iban??""}/></label>
 <label>General instructions<textarea name="general_instructions" rows={3} maxLength={1000} defaultValue={settings.general_instructions??"Transfer the exact invoice amount and submit your transaction reference for review."}/></label>
 <label>Payment reference instructions<textarea name="payment_reference_instructions" rows={2} maxLength={500} defaultValue={settings.payment_reference_instructions??"Use your PawStay invoice number as the bank transfer reference."}/></label>
 <p className="billing-disclaimer">Only enter payment account details controlled by the PawStay business and authorised for receiving its payments. Never enter a personal account you are not authorised to use.</p>
 <button className="auth-submit" type="submit"><Save size={15}/> Save payment instructions</button>
 </form></section>
 <p className="billing-footnote">Automatic payment gateway is not enabled. No card or gateway credentials are collected on this page.</p>
 </div></main>;
}
