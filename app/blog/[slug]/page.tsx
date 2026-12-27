import Link from "next/link";
import Image from "next/image";
import { notFound } from "next/navigation";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { AdSlot } from "@/app/components/ad-slot";
import { demoBlogPosts } from "@/lib/demo-blog-posts";

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const previewPost = process.env.VERCEL_ENV === "preview"
    ? demoBlogPosts.find((post) => post.slug === slug)
    : undefined;
  const db = await createSupabaseServerClient();
  const { data: dbPost } = db
    ? await db.from("blog_posts")
        .select("title,excerpt,seo_title,seo_description")
        .eq("slug", slug)
        .eq("status", "published")
        .maybeSingle()
    : { data: null };
  const post = previewPost ?? dbPost;
  return {
    title: post?.seo_title || post?.title || "Pet care guide",
    description: post?.seo_description || post?.excerpt || "PawStay pet care guide",
    alternates: { canonical: "/blog/" + encodeURIComponent(slug) }
  };
}

function inlineContent(value: string) {
  const parts = value.split(/(\[[^\]]+\]\(https:\/\/[^)]+\))/g);
  return parts.map((part, index) => {
    const match = part.match(/^\[([^\]]+)\]\((https:\/\/[^)]+)\)$/);
    return match
      ? <a key={index} href={match[2]} target="_blank" rel="noopener noreferrer">{match[1]}</a>
      : part;
  });
}

function blocks(markdown: string) {
  return markdown.split(/\n\s*\n/).map((block, index) => {
    const value = block.trim();
    if (!value) return null;
    if (value.startsWith("### ")) return <h3 key={index}>{inlineContent(value.slice(4))}</h3>;
    if (value.startsWith("## ") || value.startsWith("# ")) {
      return <h2 key={index}>{inlineContent(value.replace(/^#{1,2}\s/, ""))}</h2>;
    }
    if (value.startsWith("- ")) {
      return (
        <ul key={index}>
          {value.split("\n").filter((line) => line.startsWith("- ")).map((line, itemIndex) => (
            <li key={itemIndex}>{inlineContent(line.replace(/^-\s/, ""))}</li>
          ))}
        </ul>
      );
    }
    return <p key={index}>{inlineContent(value)}</p>;
  });
}

export default async function BlogPost({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const previewPost = process.env.VERCEL_ENV === "preview"
    ? demoBlogPosts.find((post) => post.slug === slug)
    : undefined;
  const db = await createSupabaseServerClient();
  const { data: dbPost } = db
    ? await db.from("blog_posts")
        .select("title,slug,excerpt,content_markdown,cover_image_url,category,published_at")
        .eq("slug", slug)
        .eq("status", "published")
        .maybeSingle()
    : { data: null };

  const data = previewPost ?? dbPost;
  if (!data) notFound();

  const imageAlt = previewPost?.cover_image_alt ?? data.title;

  return (
    <main className="dashboard-page">
      <header className="directory-header">
        <Link className="brand" href="/">pawstay<span className="brand-period">.</span></Link>
        <nav className="admin-header-actions">
          <Link href="/blog">All articles</Link>
          <Link href="/search">Find pet care</Link>
        </nav>
      </header>
      <article className="dashboard-wrap" style={{ maxWidth: 900 }}>
        <Link href="/blog">← Back to journal</Link>
        <div className="dashboard-heading">
          <span className="eyebrow">{data.category} · {data.published_at ? new Date(data.published_at).toLocaleDateString("en-GB") : ""}</span>
          <h1>{data.title}</h1>
          <p>{data.excerpt}</p>
        </div>
        {data.cover_image_url && (
          <div style={{ position: "relative", height: 420, borderRadius: 20, overflow: "hidden", marginBottom: 32 }}>
            <Image src={data.cover_image_url} alt={imageAlt} fill priority sizes="(max-width:900px) 100vw, 900px" unoptimized style={{ objectFit: "cover" }} />
          </div>
        )}
        <div className="blog-article-content">{blocks(data.content_markdown)}</div>
        <AdSlot placement="blog_inline" />
        <section className="dashboard-section">
          <h2>Looking for pet care?</h2>
          <p>Explore providers and compare the information available before contacting a business.</p>
          <Link href="/search">Explore the directory →</Link>
        </section>
      </article>
    </main>
  );
}
