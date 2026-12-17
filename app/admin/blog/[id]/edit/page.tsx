import Link from "next/link";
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
  const { supabase } = await requireAdminAal2();
  const { data, error } = await supabase.from("blog_posts")
    .select("id,title,slug,excerpt,content_markdown,cover_image_url,category,tags,seo_title,seo_description,status")
    .eq("id", id).maybeSingle();
  if (error || !data) notFound();
  const post = data as BlogPost;

  return <main className="dashboard-page admin-page">
    <header className="directory-header"><Link className="brand" href="/">pawstay<span className="brand-period">.</span></Link><nav className="admin-header-actions"><Link href="/admin">Admin</Link><Link href="/admin/blog">Back to blog manager</Link></nav></header>
    <div className="dashboard-wrap admin-wrap">
      <div className="dashboard-heading"><div><span className="eyebrow">EDITORIAL CONTROL</span><h1>Edit <em>article.</em></h1><p>Update the article and save it as a draft or publish it.</p></div></div>
      <section className="dashboard-section">
        <form action={saveBlogPost} className="admin-business-form">
          <input type="hidden" name="id" value={post.id}/>
          <label>Title<input name="title" required minLength={5} maxLength={180} defaultValue={post.title}/></label>
          <label>Slug<input name="slug" required defaultValue={post.slug}/></label>
          <label>Excerpt<textarea name="excerpt" rows={2} maxLength={320} defaultValue={post.excerpt}/></label>
          <label>Article content (Markdown)<textarea name="content_markdown" rows={18} required minLength={30} defaultValue={post.content_markdown}/></label>
          <div className="listing-form-row"><label>Category<input name="category" defaultValue={post.category}/></label><label>Tags<input name="tags" defaultValue={(post.tags ?? []).join(", ")}/></label></div>
          <label>Cover image URL (HTTPS)<input name="cover_image_url" type="url" defaultValue={post.cover_image_url ?? ""}/></label>
          <div className="listing-form-row"><label>SEO title<input name="seo_title" maxLength={180} defaultValue={post.seo_title ?? ""}/></label><label>SEO description<input name="seo_description" maxLength={320} defaultValue={post.seo_description ?? ""}/></label></div>
          <label>Status<select name="status" defaultValue={post.status}><option value="draft">Draft</option><option value="published">Published</option></select></label>
          <button className="admin-approve" type="submit">Save article changes</button>
        </form>
      </section>
    </div>
  </main>;
}
