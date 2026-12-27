import Link from "next/link";
import Image from "next/image";
import { notFound } from "next/navigation";
import { requireAdminAal2 } from "@/lib/supabase/admin";
import { saveBlogPost } from "@/app/admin/content-actions";

export const metadata = { title: "Edit article | PawStay Admin", robots: { index: false, follow: false } };

type BlogPost = {
  id: string; title: string; slug: string; excerpt: string; content_markdown: string;
  cover_image_url: string | null; category: string; tags: string[]; seo_title: string | null;
  seo_description: string | null; status: "draft" | "published" | "archived";
};

export default async function EditBlogPostPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const isPreview = process.env.VERCEL_ENV === "preview";
  const { supabase } = await requireAdminAal2();
  const { data, error } = await supabase.from("blog_posts")
    .select("id,title,slug,excerpt,content_markdown,cover_image_url,category,tags,seo_title,seo_description,status")
    .eq("id", id).maybeSingle();
  if (error || !data) notFound();
  const post = data as BlogPost;
  if (isPreview && post.status === "published") notFound();

  return (
    <main className="dashboard-page admin-page">
      <header className="directory-header">
        <Link className="brand" href="/">pawstay<span className="brand-period">.</span></Link>
        <nav className="admin-header-actions"><Link href="/admin">Admin</Link><Link href="/admin/blog">Back to blog manager</Link></nav>
      </header>
      <div className="dashboard-wrap admin-wrap">
        <div className="dashboard-heading">
          <div><span className="eyebrow">EDITORIAL CONTROL</span><h1>Edit <em>article.</em></h1><p>Update this article without creating a duplicate post.</p></div>
        </div>
        {isPreview && <div className="dashboard-alert" role="note">Preview editing is draft-only. Saving changes here will keep this article unpublished; use Production Admin when you are ready to publish it live.</div>}
        {post.cover_image_url && (
          <section className="dashboard-section">
            <h2>Current cover image</h2>
            <div style={{ position: "relative", width: "100%", maxWidth: 620, height: 260, borderRadius: 16, overflow: "hidden" }}>
              <Image src={post.cover_image_url} alt={post.title} fill unoptimized sizes="(max-width:620px) 100vw, 620px" style={{ objectFit: "cover" }}/>
            </div>
          </section>
        )}
        <section className="dashboard-section">
          <form action={saveBlogPost} className="admin-business-form">
            <input type="hidden" name="id" value={post.id}/>
            <label>Title<input name="title" required minLength={5} maxLength={180} defaultValue={post.title}/></label>
            <label>Slug<input name="slug" required defaultValue={post.slug}/></label>
            <label>Excerpt<textarea name="excerpt" rows={2} maxLength={320} defaultValue={post.excerpt}/></label>
            <label>Article content (Markdown)<textarea name="content_markdown" rows={20} required minLength={30} defaultValue={post.content_markdown}/></label>
            <div className="listing-form-row">
              <label>Category<input name="category" defaultValue={post.category}/></label>
              <label>Tags<input name="tags" defaultValue={(post.tags ?? []).join(", ")}/></label>
            </div>
            <label>Cover image URL (HTTPS)<input name="cover_image_url" type="url" defaultValue={post.cover_image_url ?? ""}/></label>
            <div className="listing-form-row">
              <label>SEO title<input name="seo_title" maxLength={180} defaultValue={post.seo_title ?? ""}/></label>
              <label>SEO description<input name="seo_description" maxLength={320} defaultValue={post.seo_description ?? ""}/></label>
            </div>
            <label>Status
              <select name="status" defaultValue={post.status === "published" && isPreview ? "draft" : post.status}>
                <option value="draft">Draft</option>
                <option value="archived">Archived</option>
                {!isPreview && <option value="published">Published</option>}
              </select>
            </label>
            <button className="admin-approve" type="submit">Save article changes</button>
          </form>
        </section>
        <p className="dashboard-footnote">Supported content: Markdown headings, paragraphs, lists and HTTPS links. Cover images must use an HTTPS image URL.</p>
      </div>
    </main>
  );
}
