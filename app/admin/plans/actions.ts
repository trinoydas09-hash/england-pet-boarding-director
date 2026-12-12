"use server";

import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { createSupabaseServerClient } from "@/lib/supabase/server";

const get=(form:FormData,key:string)=>String(form.get(key)??"").trim();

export async function savePlan(formData:FormData) {
  const supabase=await createSupabaseServerClient(); if(!supabase) redirect("/admin/login");
  const {data:{user}}=await supabase.auth.getUser(); if(!user||user.app_metadata?.role!=="admin") redirect("/admin/login");
  const id=get(formData,"id");
  const name=get(formData,"name");
  const code=get(formData,"code").toLowerCase();
  const description=get(formData,"description");
  const price=Number(get(formData,"price"));
  const duration=Number(get(formData,"duration_days"));
  const listingLimit=Number(get(formData,"listing_limit"));
  const period=get(formData,"billing_period");
  const sort=Number(get(formData,"sort_order")||"0");
  const benefits=get(formData,"benefits").split("\n").map(x=>x.trim()).filter(Boolean).slice(0,12);
  if(name.length<2||!/^[a-z0-9_-]{2,40}$/.test(code)||!Number.isFinite(price)||price<0||price>100000||!Number.isInteger(duration)||duration<1||duration>3660||!Number.isInteger(listingLimit)||listingLimit<1||listingLimit>1000||!["month","year","one_time"].includes(period)) redirect("/admin/plans?error=validation");
  const payload={name,code,description,price_pence:Math.round(price*100),currency:"GBP",billing_period:period,duration_days:duration,listing_limit:listingLimit,is_featured:formData.get("is_featured")==="on",is_active:formData.get("is_active")==="on",benefits,sort_order:Number.isInteger(sort)?sort:0,updated_at:new Date().toISOString()};
  const result=id
    ? await supabase.from("plans").update(payload).eq("id",id).select("id").single()
    : await supabase.from("plans").insert(payload).select("id").single();
  if(result.error || !result.data) redirect("/admin/plans?error=save");
  await supabase.from("audit_logs").insert({
    actor_user_id:user.id,
    action:id?"subscription_plan.updated":"subscription_plan.created",
    entity_type:"plan",
    entity_id:result.data.id,
    details:{code,name,price_pence:payload.price_pence,currency:"GBP",billing_period:period}
  });
  revalidatePath("/admin/plans"); revalidatePath("/dashboard/billing");
  redirect("/admin/plans?updated=1");
}
