"use server";

import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { requireAdminAal2 } from "@/lib/supabase/admin";

export async function reviewManualPayment(formData: FormData) {
  const { supabase, user } = await requireAdminAal2();

  const paymentId = String(formData.get("payment_id") ?? "").trim();
  const decision = String(formData.get("decision") ?? "").trim();
  const notes = String(formData.get("review_notes") ?? "").trim();
  if (!paymentId || !["approve","reject"].includes(decision) || notes.length < 10 || notes.length > 3000) {
    redirect("/admin/payments?error=review");
  }

  const { error } = await supabase.rpc("admin_review_manual_payment", {
    p_payment_id: paymentId,
    p_decision: decision,
    p_notes: notes
  });
  if (error) redirect("/admin/payments?error=transaction");
  revalidatePath("/admin/payments");
  revalidatePath("/admin");
  revalidatePath("/dashboard/billing");
  redirect("/admin/payments?updated=1");
}
