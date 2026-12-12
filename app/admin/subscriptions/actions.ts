"use server";

import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { createSupabaseServerClient } from "@/lib/supabase/server";

export async function manageSubscription(formData:FormData) {
 const supabase=await createSupabaseServerClient(); if(!supabase) redirect("/admin/login");
 const {data:{user}}=await supabase.auth.getUser(); if(!user||user.app_metadata?.role!=="admin") redirect("/admin/login");
 const id=String(formData.get("subscription_id")??"").trim();
 const action=String(formData.get("action")??"").trim();
 const notes=String(formData.get("notes")??"").trim();
 const planId=String(formData.get("plan_id")??"").trim();
 if(!id||!["activate","extend","cancel","change_plan"].includes(action)||notes.length<10||notes.length>3000) redirect("/admin/subscriptions?error=validation");
 const {error}=await supabase.rpc("admin_manage_subscription",{p_subscription_id:id,p_action:action,p_notes:notes,p_plan_id:planId||null});
 if(error) redirect("/admin/subscriptions?error=action");
 revalidatePath("/admin/subscriptions"); revalidatePath("/admin"); revalidatePath("/dashboard/billing");
 redirect("/admin/subscriptions?updated=1");
}
