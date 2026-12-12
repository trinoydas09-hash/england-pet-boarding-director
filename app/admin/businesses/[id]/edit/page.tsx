import Link from "next/link";
import { notFound,redirect } from "next/navigation";
import { ArrowLeft,PawPrint,ShieldCheck } from "lucide-react";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { BusinessForm } from "../../../business-form";
export const metadata={title:"Edit business | PawStay Admin",robots:{index:false,follow:false}};
export default async function EditBusinessPage({params,searchParams}:{params:Promise<{id:string}>;searchParams:Promise<{error?:string}>}){
 const {id}=await params;const query=await searchParams;const supabase=await createSupabaseServerClient();if(!supabase)redirect("/admin/login");
 const {data:{user}}=await supabase.auth.getUser();if(!user||user.app_metadata?.role!=="admin")redirect("/admin/login");
 const [{data,error},{data:photos}]=await Promise.all([
  supabase.from("provider_listings").select("id,business_name,town,county,description,postcode_area,full_postcode,public_address,phone,contact_email,website_url,licence_number,licensing_council,licence_evidence_url,photo_url,latitude,longitude,price_from,pet_types,services,amenities,social_links").eq("id",id).maybeSingle(),
  supabase.from("provider_listing_photos").select("photo_url").eq("listing_id",id).order("sort_order")
 ]);
 if(error||!data)notFound();
 return <main className="dashboard-page admin-page"><header className="directory-header"><Link className="brand" href="/"><span className="brand-mark"><PawPrint size={19}/></span><span>pawstay<span className="brand-period">.</span></span></Link><Link href="/admin/businesses" className="back-home"><ArrowLeft size={14}/> Business management</Link></header>
 <div className="dashboard-wrap admin-wrap"><div className="dashboard-heading"><div><span className="eyebrow">BUSINESS RECORD</span><h1>Edit <em>business.</em></h1><p>Changes reset public verification and return the listing to draft review.</p></div><div className="dashboard-user"><span>Administrator</span><b>{user.email}</b><small><ShieldCheck size={13}/> Trusted access</small></div></div>
 {query.error&&<div className="dashboard-alert">Could not save changes: {query.error}. Check the fields and try again.</div>}
 <section className="dashboard-section"><BusinessForm userId={user.id} business={{...data,photos:photos??[]}}/></section></div></main>;
}
