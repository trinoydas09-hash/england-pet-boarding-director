import Link from "next/link";
import { redirect } from "next/navigation";
import { ArrowLeft, PawPrint, ShieldCheck } from "lucide-react";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { BusinessForm } from "../../business-form";
export const metadata={title:"Add business | PawStay Admin",robots:{index:false,follow:false}};
export default async function NewBusinessPage({searchParams}:{searchParams:Promise<{error?:string}>}){
 const params=await searchParams;const supabase=await createSupabaseServerClient();if(!supabase)redirect("/admin/login");
 const {data:{user}}=await supabase.auth.getUser();if(!user||user.app_metadata?.role!=="admin")redirect("/admin/login");
 return <main className="dashboard-page admin-page"><header className="directory-header"><Link className="brand" href="/"><span className="brand-mark"><PawPrint size={19}/></span><span>pawstay<span className="brand-period">.</span></span></Link><Link href="/admin/businesses" className="back-home"><ArrowLeft size={14}/> Business management</Link></header>
 <div className="dashboard-wrap admin-wrap"><div className="dashboard-heading"><div><span className="eyebrow">DIRECTORY MANAGEMENT</span><h1>Add a <em>business.</em></h1><p>Create a draft listing. It remains private until reviewed and verified.</p></div><div className="dashboard-user"><span>Administrator</span><b>{user.email}</b><small><ShieldCheck size={13}/> Trusted access</small></div></div>
 {params.error&&<div className="dashboard-alert">The business could not be saved. Error: {params.error}. Please check the submitted fields.</div>}
 <section className="dashboard-section"><BusinessForm userId={user.id}/></section></div></main>;
}
