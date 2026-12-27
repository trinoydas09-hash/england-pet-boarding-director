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
  id: string;
  title: string;
  slug: string;
  excerpt: string;
  cover_image_url: string | null;
  category: string;
  published_at: string | null;
};

export default async function BlogPage() {
  const db = await createSupabaseServerClient();
  const { data } = db
    ? await db.from("blog_posts")
        .select("id,title,slug,excerpt,cover_image_url,category,published_at")
        .eq("status", "published")
        .order("published_at", { ascending: false })
        .limit(24)
    : { data: [] };

  const previewPosts: BlogRow[] = process.env.VERCEL_ENV === "preview"
    ? demoBlogPosts.map(({ id, title, slug, excerpt, cover_image_url, category, published_at }) => ({
        id, title, slug, excerpt, cover_image_url, category, published_at
      }))
    : [];

  const articles = [...previewPosts, ...((data ?? []) as BlogRow[])]
    .sort((a, b) => new Date(b.published_at ?? 0).getTime() - new Date(a.published_at ?? 0).getTime());

  return (
    <main className="dashboard-page">
      <header className="directory-header">
        <Link className="brand" href="/">pawstay<span className="brand-period">.</span></Link>
        <nav className="admin-header-actions">
          <Link href="/">Home</Link>
          <Link href="/search">Find pet care</Link>
          <Link href="/for-businesses">List your business</Link>
        </nav>
      </header>
      <section className="dashboard-wrap">
        <div className="dashboard-heading">
          <div>
            <span className="eyebrow">THE PAWSTAY JOURNAL</span>
            <h1>Pet care, <em>made clearer.</em></h1>
            <p>Practical guides for choosing boarding, preparing for a stay and caring for your companion.</p>
          </div>
        </div>
        {articles.length ? (
          <div className="featured-grid">
            {articles.map((p) => (
              <article className="featured-card" key={p.id}>
                {p.cover_image_url && (
                  <Link href={"/blog/" + p.slug} className="featured-image">
                    <Image src={p.cover_image_url} alt={p.title} fill sizes="(max-width:760px) 100vw, 33vw" unoptimized />
                  </Link>
                )}
                <div className="featured-card-content">
                  <span className="featured-location">{p.category} · {p.published_at ? new Date(p.published_at).toLocaleDateString("en-GB") : ""}</span>
                  <h2><Link href={"/blog/" + p.slug}>{p.title}</Link></h2>
                  <p>{p.excerpt}</p>
                  <Link href={"/blog/" + p.slug}>Read article →</Link>
                </div>
              </article>
            ))}
          </div>
        ) : (
          <div className="dashboard-empty">
            <h2>Helpful guides are on their way.</h2>
            <p>Our editorial team is preparing practical pet-care resources. Please check back soon.</p>
          </div>
        )}
      </section>
    </main>
  );
}
