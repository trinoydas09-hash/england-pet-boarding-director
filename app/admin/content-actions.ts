"use server";
import {redirect} from "next/navigation";import {revalidatePath} from "next/cache";import {requireAdminAal2} from "@/lib/supabase/admin";
import { demoBlogPosts } from "@/lib/demo-blog-posts";
const v=(f:FormData,k:string)=>String(f.get(k)??"").trim();const slug=(s:string)=>s.toLowerCase().normalize("NFKD").replace(/[\u0300-\u036f]/g,"").replace(/[^a-z0-9]+/g,"-").replace(/^-|-$/g,"").slice(0,90);const https=(s:string)=>{try{return new URL(s).protocol==="https:"}catch{return false}};
export async function saveBlogPost(f: FormData) {
  const { supabase, user } = await requireAdminAal2();
  const id = v(f, "id");
  const title = v(f, "title");
  const s = slug(v(f, "slug") || title);
  const excerpt = v(f, "excerpt");
  const content = v(f, "content_markdown");
  const cover = v(f, "cover_image_url");
  const category = v(f, "category") || "Pet care";
  const requestedStatus = v(f, "status");
  const status = requestedStatus === "published" ? "published" : requestedStatus === "archived" ? "archived" : "draft";
  if (process.env.VERCEL_ENV === "preview" && status === "published") redirect("/admin/blog?error=preview-publish-blocked");
  const seoTitle = v(f, "seo_title");
  const seoDescription = v(f, "seo_description");
  const tags = v(f, "tags").split(",").map((x) => x.trim()).filter(Boolean).slice(0, 12);

  if (
    title.length < 5 || title.length > 180 || !s ||
    excerpt.length > 320 || content.length < 30 || content.length > 100000 ||
    category.length > 80 || seoTitle.length > 180 || seoDescription.length > 320 ||
    tags.some((tag) => tag.length > 40) || (cover && !https(cover))
  ) {
    redirect("/admin/blog?error=validation");
  }

  let existing: {
    id: string;
    slug: string;
    status: string;
    author_id: string | null;
    published_at: string | null;
  } | null = null;

  if (id) {
    const lookup = await supabase
      .from("blog_posts")
      .select("id,slug,status,author_id,published_at")
      .eq("id", id)
      .maybeSingle();

    if (lookup.error || !lookup.data) redirect("/admin/blog?error=missing");
    existing = lookup.data;

    // Preview and Production share the CMS database. Do not let a Preview
    // deployment overwrite or unpublish a live published article.
    if (process.env.VERCEL_ENV === "preview" && existing.status === "published") {
      redirect("/admin/blog?error=production-content");
    }
  }

  const now = new Date().toISOString();
  const payload = {
    title,
    slug: s,
    excerpt,
    content_markdown: content,
    cover_image_url: cover || null,
    category,
    tags,
    seo_title: seoTitle || null,
    seo_description: seoDescription || null,
    status,
    author_id: existing?.author_id ?? user.id,
    published_at: status === "published"
      ? (existing?.status === "published" && existing.published_at ? existing.published_at : now)
      : null,
    updated_at: now
  };

  const result = id
    ? await supabase.from("blog_posts").update(payload).eq("id", id).select("id,slug").maybeSingle()
    : await supabase.from("blog_posts").insert(payload).select("id,slug").single();

  if (result.error || !result.data) redirect("/admin/blog?error=save");

  revalidatePath("/blog");
  revalidatePath("/sitemap.xml");
  if (existing?.slug) revalidatePath("/blog/" + existing.slug);
  revalidatePath("/blog/" + result.data.slug);
  redirect("/admin/blog?saved=1");
}

export async function importPreviewBlogPostsAsDrafts() {
  const { supabase, user } = await requireAdminAal2();
  if (process.env.VERCEL_ENV !== "preview") redirect("/admin/blog?error=preview-only");

  const { data: existing, error: lookupError } = await supabase
    .from("blog_posts")
    .select("slug");
  if (lookupError) redirect("/admin/blog?error=import");

  const existingSlugs = new Set((existing ?? []).map((row) => row.slug));
  const missing = demoBlogPosts.filter((post) => !existingSlugs.has(post.slug));
  if (!missing.length) redirect("/admin/blog?saved=1");

  const now = new Date().toISOString();
  const drafts = missing.map((post) => ({
    title: post.title,
    slug: post.slug,
    excerpt: post.excerpt,
    content_markdown: post.content_markdown,
    cover_image_url: post.cover_image_url,
    category: post.category,
    tags: [post.category.toLowerCase().replace(/[^a-z0-9]+/g, "-"), "pet-care"],
    seo_title: post.seo_title,
    seo_description: post.seo_description,
    status: "draft",
    author_id: user.id,
    published_at: null,
    created_at: now,
    updated_at: now
  }));

  const { error } = await supabase.from("blog_posts").insert(drafts);
  if (error) redirect("/admin/blog?error=import");
  revalidatePath("/admin/blog");
  revalidatePath("/blog");
  redirect("/admin/blog?saved=1");
}

export async function setBlogStatus(f: FormData) {
  const { supabase } = await requireAdminAal2();
  const id = v(f, "id");
  const status = v(f, "status");
  if (!id || !["draft", "published", "archived"].includes(status)) {
    redirect("/admin/blog?error=validation");
  }
  if (process.env.VERCEL_ENV === "preview" && status === "published") {
    redirect("/admin/blog?error=preview-publish-blocked");
  }

  const { data: existing, error: lookupError } = await supabase
    .from("blog_posts")
    .select("slug,status")
    .eq("id", id)
    .maybeSingle();
  if (lookupError || !existing) redirect("/admin/blog?error=missing");
  if (process.env.VERCEL_ENV === "preview" && existing.status === "published") {
    redirect("/admin/blog?error=production-content");
  }

  const { error } = await supabase.from("blog_posts").update({
    status,
    published_at: status === "published" ? new Date().toISOString() : null,
    updated_at: new Date().toISOString()
  }).eq("id", id);
  if (error) redirect("/admin/blog?error=save");
  revalidatePath("/blog");
  revalidatePath("/sitemap.xml");
  revalidatePath("/blog/" + existing.slug);
  redirect("/admin/blog?saved=1");
}

export async function deleteBlogPost(f: FormData) {
  const { supabase } = await requireAdminAal2();
  const id = v(f, "id");
  if (!id) redirect("/admin/blog?error=validation");

  const { data: existing, error: lookupError } = await supabase
    .from("blog_posts")
    .select("slug,status")
    .eq("id", id)
    .maybeSingle();
  if (lookupError || !existing) redirect("/admin/blog?error=missing");
  if (process.env.VERCEL_ENV === "preview" && existing.status === "published") {
    redirect("/admin/blog?error=production-content");
  }

  const { error } = await supabase.from("blog_posts").delete().eq("id", id);
  if (error) redirect("/admin/blog?error=save");
  revalidatePath("/blog");
  revalidatePath("/sitemap.xml");
  revalidatePath("/blog/" + existing.slug);
  redirect("/admin/blog?saved=1");
}
const slots=["home_hero","home_between_sections","directory_sidebar","search_results","blog_sidebar","blog_inline","site_footer"];
export async function saveAdCampaign(f:FormData){const {supabase,user}=await requireAdminAal2();const id=v(f,"id"),campaign_name=v(f,"campaign_name"),advertiser_name=v(f,"advertiser_name"),image_url=v(f,"image_url"),destination_url=v(f,"destination_url"),placement=v(f,"placement"),status=v(f,"status"),start=v(f,"starts_at"),end=v(f,"ends_at");if(campaign_name.length<2||campaign_name.length>160||advertiser_name.length<2||advertiser_name.length>160||!https(image_url)||!https(destination_url)||!slots.includes(placement)||!["draft","active","paused","ended"].includes(status)||(start&&end&&new Date(end)<=new Date(start)))redirect("/admin/ads?error=validation");const payload={campaign_name,advertiser_name,image_url,destination_url,placement,status,starts_at:start?new Date(start).toISOString():null,ends_at:end?new Date(end).toISOString():null,alt_text:v(f,"alt_text").slice(0,250),created_by:user.id,updated_at:new Date().toISOString()};const r=id?await supabase.from("ad_campaigns").update(payload).eq("id",id).select("id").maybeSingle():await supabase.from("ad_campaigns").insert(payload).select("id").single();if(r.error||!r.data)redirect("/admin/ads?error=save");revalidatePath("/");revalidatePath("/search");revalidatePath("/blog");redirect("/admin/ads?saved=1")}
export async function setAdStatus(f:FormData){const {supabase}=await requireAdminAal2();const id=v(f,"id"),status=v(f,"status");if(!id||!["draft","active","paused","ended"].includes(status))redirect("/admin/ads?error=validation");const {error}=await supabase.from("ad_campaigns").update({status,updated_at:new Date().toISOString()}).eq("id",id);if(error)redirect("/admin/ads?error=save");revalidatePath("/");revalidatePath("/search");revalidatePath("/blog");redirect("/admin/ads?saved=1")}
export async function deleteAdCampaign(f:FormData){const {supabase}=await requireAdminAal2();const id=v(f,"id");if(!id)redirect("/admin/ads?error=validation");const {error}=await supabase.from("ad_campaigns").delete().eq("id",id);if(error)redirect("/admin/ads?error=save");revalidatePath("/");revalidatePath("/search");revalidatePath("/blog");redirect("/admin/ads?saved=1")}
