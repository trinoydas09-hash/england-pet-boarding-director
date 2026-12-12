import { redirect } from "next/navigation";
import { createSupabaseServerClient } from "@/lib/supabase/server";

export async function requireAdminAal2() {
  const supabase = await createSupabaseServerClient();
  if (!supabase) redirect("/admin/login?error=configuration");

  const { data: { user }, error: userError } = await supabase.auth.getUser();
  if (userError || !user || user.app_metadata?.role !== "admin") {
    redirect("/admin/login?error=not-admin");
  }

  const { data: assurance, error: assuranceError } =
    await supabase.auth.mfa.getAuthenticatorAssuranceLevel();

  if (assuranceError || assurance.currentLevel !== "aal2") {
    redirect("/admin/mfa");
  }

  return { supabase, user };
}
