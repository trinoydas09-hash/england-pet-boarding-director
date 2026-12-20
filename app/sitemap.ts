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
    },
    { url: `${siteUrl}/about`, lastModified: now, changeFrequency: "monthly", priority: 0.5 },
    { url: `${siteUrl}/contact`, lastModified: now, changeFrequency: "yearly", priority: 0.4 },
    { url: `${siteUrl}/privacy`, lastModified: now, changeFrequency: "yearly", priority: 0.3 }
  ];

  const supabase = await createSupabaseServerClient();
  if (!supabase) return routes;

  const { data: posts } = await supabase.from("blog_posts").select("slug, updated_at").eq("status", "published").order("published_at", { ascending: false });
  const { data, error } = await supabase
    .from("provider_listings")
    .select("slug, updated_at")
    .eq("status", "published")
    .eq("is_verified", true)
    .eq("verification_status", "verified")
    .order("updated_at", { ascending: false });

  const blogRoutes = (posts ?? []).map((post) => ({ url: `${siteUrl}/blog/${encodeURIComponent(post.slug)}`, lastModified: post.updated_at ? new Date(post.updated_at) : now, changeFrequency: "monthly" as const, priority: 0.65 }));
  routes.push({ url: `${siteUrl}/blog`, lastModified: now, changeFrequency: "weekly", priority: 0.75 }, ...blogRoutes);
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