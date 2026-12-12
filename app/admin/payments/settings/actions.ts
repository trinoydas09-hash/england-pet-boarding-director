"use server";

import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { createSupabaseServerClient } from "@/lib/supabase/server";

const get=(form:FormData,key:string)=>String(form.get(key)??"").trim();

export async function savePaymentInstructions(formData:FormData) {
 const supabase=await createSupabaseServerClient(); if(!supabase) redirect("/admin/login");
 const {data:{user}}=await supabase.auth.getUser(); if(!user||user.app_metadata?.role!=="admin") redirect("/admin/login");
 const payload={
  manual_enabled:formData.get("manual_enabled")==="on",
  bank_name:get(formData,"bank_name")||null,
  account_name:get(formData,"account_name")||null,
  sort_code:get(formData,"sort_code")||null,
  account_number:get(formData,"account_number")||null,
  iban:get(formData,"iban")||null,
  payment_reference_instructions:get(formData,"payment_reference_instructions").slice(0,500),
  general_instructions:get(formData,"general_instructions").slice(0,1000),
  updated_by:user.id,
  updated_at:new Date().toISOString()
 };
 if(payload.manual_enabled && !payload.bank_name && !payload.iban) redirect("/admin/payments/settings?error=details");
 const {error}=await supabase.from("payment_methods").update(payload).eq("id",true);
 if(error) redirect("/admin/payments/settings?error=save");
 revalidatePath("/admin/payments/settings"); revalidatePath("/dashboard/billing");
 redirect("/admin/payments/settings?updated=1");
}
