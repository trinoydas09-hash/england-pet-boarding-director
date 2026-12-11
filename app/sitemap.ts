import type { MetadataRoute } from "next";
import { createSupabaseServerClient } from "@/lib/supabase/server";

const siteUrl = "https://england-pet-boarding-directory.vercel.app";

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const now = new Date();
  const routes: MetadataRoute.Sitemap = [
    {
      url: siteUrl,
      lastModified: now,
      changeFrequency: "weekly",
      priority: 1
    },
    {
      url: `${siteUrl}/for-businesses`,
      lastModified: now,
      changeFrequency: "monthly",
      priority: 0.7
    }
  ];

  const supabase = await createSupabaseServerClient();
  if (!supabase) return routes;

  const { data, error } = await supabase
    .from("provider_listings")
    .select("slug, updated_at")
    .eq("status", "published")
    .eq("is_verified", true)
    .eq("verification_status", "verified")
    .order("updated_at", { ascending: false });

  if (error || !data) return routes;

  return [
    ...routes,
    ...data.map((listing) => ({
      url: `${siteUrl}/providers/${encodeURIComponent(listing.slug)}`,
      lastModified: listing.updated_at ? new Date(listing.updated_at) : now,
      changeFrequency: "monthly" as const,
      priority: 0.6
    }))
  ];
}