import Link from "next/link";
import { redirect } from "next/navigation";
import { ArrowLeft, PawPrint, PlusCircle, Save, ShieldCheck } from "lucide-react";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { savePlan } from "./actions";

export const metadata={title:"Subscription plans | PawStay Admin",robots:{index:false,follow:false}};
type Plan={id:string;code:string;name:string;description:string;price_pence:number;billing_period:string;duration_days:number;listing_limit:number;is_featured:boolean;is_active:boolean;benefits:string[];sort_order:number};

function PlanForm({plan}:{plan?:Plan}) {
 return <form action={savePlan} className="admin-plan-form">
  <input type="hidden" name="id" value={plan?.id??""}/>
  <div className="listing-form-row"><label>Plan name<input name="name" required minLength={2} maxLength={80} defaultValue={plan?.name??""} placeholder="e.g. Business Plus"/></label><label>Unique code<input name="code" required pattern="[a-z0-9_-]{2,40}" defaultValue={plan?.code??""} placeholder="business_plus"/></label></div>
  <label>Description<input name="description" maxLength={500} defaultValue={plan?.description??""}/></label>
  <div className="listing-form-row"><label>Price (£)<input name="price" type="number" min="0" max="100000" step="0.01" required defaultValue={plan?(plan.price_pence/100).toFixed(2):"10.00"}/></label><label>Billing period<select name="billing_period" defaultValue={plan?.billing_period??"month"}><option value="month">Monthly</option><option value="year">Yearly</option><option value="one_time">One-time</option></select></label><label>Duration (days)<input name="duration_days" type="number" min="1" max="3660" required defaultValue={plan?.duration_days??30}/></label></div>
  <div className="listing-form-row"><label>Listing limit<input name="listing_limit" type="number" min="1" max="1000" required defaultValue={plan?.listing_limit??1}/></label><label>Display order<input name="sort_order" type="number" defaultValue={plan?.sort_order??0}/></label></div>
  <label>Benefits (one per line)<textarea name="benefits" rows={3} defaultValue={(plan?.benefits??[]).join("\n")}/></label>
  <div className="listing-checks"><label><input type="checkbox" name="is_featured" defaultChecked={plan?.is_featured??false}/> Featured placement</label><label><input type="checkbox" name="is_active" defaultChecked={plan?.is_active??true}/> Plan available to providers</label></div>
  <button className="admin-approve" type="submit"><Save size={15}/> {plan?"Save plan":"Create plan"}</button>
 </form>;
}

export default async function AdminPlansPage({searchParams}:{searchParams:Promise<{updated?:string;error?:string}>}) {
 const params=await searchParams; const supabase=await createSupabaseServerClient(); if(!supabase) redirect("/admin/login");
 const {data:{user}}=await supabase.auth.getUser(); if(!user) redirect("/admin/login"); if(user.app_metadata?.role!=="admin") redirect("/");
 const {data,error}=await supabase.from("plans").select("id,code,name,description,price_pence,billing_period,duration_days,listing_limit,is_featured,is_active,benefits,sort_order").order("sort_order");
 const plans=(data??[]) as Plan[];
 return <main className="dashboard-page admin-page"><header className="directory-header"><Link className="brand" href="/"><span className="brand-mark"><PawPrint size={19}/></span><span>pawstay<span className="brand-period">.</span></span></Link><Link href="/admin" className="back-home"><ArrowLeft size={14}/> Admin overview</Link></header>
 <div className="dashboard-wrap admin-wrap"><div className="dashboard-heading"><div><span className="eyebrow">REVENUE CONFIGURATION</span><h1>Subscription <em>plans.</em></h1><p>Edit GBP prices, billing periods, duration, listing limits and plan benefits. Existing invoices retain their saved price snapshots.</p></div><div className="dashboard-user"><span>Admin access</span><b>{user.email}</b><small><ShieldCheck size={13}/> Trusted administrator</small></div></div>
 {params.updated==="1"&&<div className="dashboard-alert success">Plan saved. New invoices will use the updated price.</div>}
 {params.error&&<div className="dashboard-alert">The plan could not be saved. Check the fields and unique plan code.</div>}
 {error&&<div className="dashboard-alert">Could not load subscription plans.</div>}
 <section className="dashboard-section"><div className="dashboard-section-title"><div><span className="eyebrow">CURRENT CONFIGURATION</span><h2>{plans.length} plans</h2></div></div>
 <div className="admin-plans-list">{plans.map(plan=><article className="admin-plan-card" key={plan.id}><div className="admin-plan-card-head"><div><h3>{plan.name}</h3><span>{plan.code} · {plan.is_active?"Available":"Disabled"}</span></div><strong>£{(plan.price_pence/100).toFixed(2)}<small> / {plan.billing_period}</small></strong></div><PlanForm plan={plan}/></article>)}</div>
 </section>
 <section className="dashboard-section"><div className="dashboard-section-title"><div><span className="eyebrow">NEW OFFER</span><h2>Create a plan</h2></div><PlusCircle size={19}/></div><PlanForm/></section>
 <p className="billing-footnote">Suggested initial prices are configuration defaults only; they are not validated market rates. Deactivate a plan rather than deleting a plan already referenced by invoices or subscriptions.</p>
 </div></main>;
}
