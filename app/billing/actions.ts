"use server";

import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { createSupabaseServerClient } from "@/lib/supabase/server";

function value(formData: FormData, key: string) {
  const item = formData.get(key);
  return typeof item === "string" ? item.trim() : "";
}

export async function createBillingInvoice(formData: FormData) {
  const supabase = await createSupabaseServerClient();
  if (!supabase) redirect("/auth?message=configuration");
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) redirect("/auth");

  const listingId = value(formData,"listing_id");
  const planId = value(formData,"plan_id");
  if (!listingId || !planId) redirect("/dashboard/billing?error=selection");

  const { data: invoiceId, error } = await supabase.rpc("provider_create_invoice", {
    p_listing_id: listingId,
    p_plan_id: planId
  });
  if (error || !invoiceId) {
    const message = error?.message?.toLowerCase() ?? "";
    if (message.includes("not fully configured")) redirect("/dashboard/billing?error=payment-config");
    redirect("/dashboard/billing?error=invoice");
  }
  revalidatePath("/dashboard/billing");
  redirect(`/dashboard/billing/invoices/${invoiceId}`);
}

export async function submitManualPayment(formData: FormData) {
  const supabase = await createSupabaseServerClient();
  if (!supabase) redirect("/auth?message=configuration");
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) redirect("/auth");

  const invoiceId = value(formData,"invoice_id");
  const reference = value(formData,"transaction_reference");
  const proofUrl = value(formData,"proof_url");
  if (!invoiceId || reference.length < 3 || reference.length > 160) {
    redirect(`/dashboard/billing/invoices/${invoiceId}?error=reference`);
  }
  if (proofUrl) {
    try {
      const parsed = new URL(proofUrl);
      if (parsed.protocol !== "https:") throw new Error("https required");
    } catch {
      redirect(`/dashboard/billing/invoices/${invoiceId}?error=proof`);
    }
  }

  const { error } = await supabase.rpc("submit_manual_payment", {
    p_invoice_id: invoiceId,
    p_transaction_reference: reference,
    p_proof_url: proofUrl || null
  });
  if (error) redirect(`/dashboard/billing/invoices/${invoiceId}?error=payment`);
  revalidatePath("/dashboard/billing");
  revalidatePath(`/dashboard/billing/invoices/${invoiceId}`);
  redirect(`/dashboard/billing/invoices/${invoiceId}?submitted=1`);
}
