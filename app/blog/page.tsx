import Link from "next/link";
import Image from "next/image";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { demoBlogPosts } from "@/lib/demo-blog-posts";

export const metadata = {
  title: "Pet care advice and guides",
  description: "Helpful pet boarding, travel and care guides for pet owners across England.",
  alternates: { canonical: "/blog" }
};

type BlogRow = {
  id: string; title: string; slug: string; excerpt: string;
  cover_image_url: string | null; category: string; published_at: string | null;
};

export default async function BlogPage() {
  const isPreview = process.env.VERCEL_ENV === "preview";
  const db = await createSupabaseServerClient();
  let data: BlogRow[] = [];

  if (db) {
    const { data: authData } = await db.auth.getUser();
    const previewAdmin = isPreview && authData.user?.app_metadata?.role === "admin";
    const result = previewAdmin
      ? await db.from("blog_posts")
          .select("id,title,slug,excerpt,cover_image_url,category,published_at")
          .in("status", ["published", "draft"])
          .order("updated_at", { ascending: false }).limit(100)
      : await db.from("blog_posts")
          .select("id,title,slug,excerpt,cover_image_url,category,published_at")
          .eq("status", "published")
          .order("published_at", { ascending: false }).limit(24);
    data = (result.data ?? []) as BlogRow[];
  }

  const databaseSlugs = new Set(data.map((post) => post.slug));
  const previewPosts: BlogRow[] = isPreview
    ? demoBlogPosts
        .filter((post) => !databaseSlugs.has(post.slug))
        .map(({ id, title, slug, excerpt, cover_image_url, category, published_at }) => ({
          id, title, slug, excerpt, cover_image_url, category, published_at
        }))
    : [];

  const articles = [...data, ...previewPosts]
    .sort((a, b) => new Date(b.published_at ?? 0).getTime() - new Date(a.published_at ?? 0).getTime());

  return (
    <main className="dashboard-page">
      <header className="directory-header">
        <Link className="brand" href="/">pawstay<span className="brand-period">.</span></Link>
        <nav className="admin-header-actions">
          <Link href="/">Home</Link><Link href="/search">Find pet care</Link><Link href="/for-businesses">List your business</Link>
        </nav>
      </header>
      <section className="dashboard-wrap">
        <div className="dashboard-heading">
          <div><span className="eyebrow">THE PAWSTAY JOURNAL</span><h1>Pet care, <em>made clearer.</em></h1><p>Practical guides for choosing boarding, preparing for a stay and caring for your companion.</p></div>
        </div>
        {articles.length ? (
          <div className="featured-grid">
            {articles.map((post) => (
              <article className="featured-card" key={post.slug}>
                {post.cover_image_url && (
                  <Link href={"/blog/" + post.slug} className="featured-image">
                    <Image src={post.cover_image_url} alt={post.title} fill sizes="(max-width:760px) 100vw, 33vw" unoptimized />
                  </Link>
                )}
                <div className="featured-card-content">
                  <span className="featured-location">{post.category} · {post.published_at ? new Date(post.published_at).toLocaleDateString("en-GB") : "Preview draft"}</span>
                  <h2><Link href={"/blog/" + post.slug}>{post.title}</Link></h2>
                  <p>{post.excerpt}</p>
                  <Link href={"/blog/" + post.slug}>Read article →</Link>
                </div>
              </article>
            ))}
          </div>
        ) : (
          <div className="dashboard-empty"><h2>Helpful guides are on their way.</h2><p>Our editorial team is preparing practical pet-care resources. Please check back soon.</p></div>
        )}
      </section>
    </main>
  );
}
