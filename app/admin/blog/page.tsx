import Link from "next/link";
import { requireAdminAal2 } from "@/lib/supabase/admin";
import { saveBlogPost, setBlogStatus, deleteBlogPost, importPreviewBlogPostsAsDrafts } from "@/app/admin/content-actions";
import { demoBlogPosts } from "@/lib/demo-blog-posts";

export const metadata = { title: "Blog manager | PawStay Admin", robots: { index: false, follow: false } };

type BlogRow = {
  id: string; title: string; slug: string; excerpt: string; category: string;
  status: string; published_at: string | null; cover_image_url: string | null;
};

export default async function AdminBlog({ searchParams }: { searchParams: Promise<{ saved?: string; error?: string }> }) {
  const q = await searchParams;
  const isPreview = process.env.VERCEL_ENV === "preview";
  const { supabase } = await requireAdminAal2();
  const { data, error } = await supabase.from("blog_posts")
    .select("id,title,slug,excerpt,category,status,published_at,cover_image_url")
    .order("updated_at", { ascending: false }).limit(100);

  const posts = (data ?? []) as BlogRow[];
  const importedSlugs = new Set(posts.map((post) => post.slug));
  const missingDemoCount = demoBlogPosts.filter((post) => !importedSlugs.has(post.slug)).length;

  const errorMessages: Record<string, string> = {
    validation: "Please check the required fields, length limits and HTTPS cover-image URL.",
    missing: "This article could not be found. Refresh the Blog Manager and try again.",
    save: "The article could not be saved. Check the fields and try again.",
    import: "The preview articles could not be imported as drafts. Check your admin access and try again.",
    "preview-only": "This import action is available only in a Preview deployment.",
    "preview-publish-blocked": "Publishing from Preview is disabled because Preview and Production share the same CMS database. Publish from Production Admin after your final review.",
    "production-content": "This is a published Production article. Preview cannot edit, unpublish or delete it. Use the Production Admin for live content."
  };

  return (
    <main className="dashboard-page admin-page">
      <header className="directory-header">
        <Link className="brand" href="/">pawstay<span className="brand-period">.</span></Link>
        <nav className="admin-header-actions">
          <Link href="/admin">Admin</Link><Link href="/admin/ads">Ads</Link>
          <Link href="/blog" target="_blank">View blog ↗</Link>
        </nav>
      </header>
      <div className="dashboard-wrap admin-wrap">
        <div className="dashboard-heading">
          <div><span className="eyebrow">EDITORIAL CONTROL</span><h1>Blog <em>manager.</em></h1><p>Create, edit and manage PawStay pet-care articles.</p></div>
        </div>
        {q.saved && <div className="dashboard-alert success">Changes saved successfully.</div>}
        {q.error && <div className="dashboard-alert">{errorMessages[q.error] ?? "The requested action could not be completed."}</div>}

        {isPreview && (
          <section className="dashboard-section">
            <div className="dashboard-alert" role="note">
              <strong>Preview content safety:</strong> Preview and Production share the same CMS database. The five sample guides below are currently code-managed. Importing creates unpublished draft copies for Admin editing; drafts are visible to Admin only and do not appear on the public Production blog. Publishing, editing, unpublishing or deleting existing published articles is blocked from Preview.
            </div>
            <h2>Preview sample articles</h2>
            <p>{missingDemoCount ? `${missingDemoCount} of 5 sample guides are not yet in the editable CMS.` : "All five sample guides have an editable CMS draft."}</p>
            {missingDemoCount > 0 ? (
              <form action={importPreviewBlogPostsAsDrafts}>
                <button type="submit" className="admin-approve">Import missing sample guides as drafts</button>
              </form>
            ) : (
              <p className="dashboard-footnote">You can edit these draft articles below. Preview never publishes them to the live website.</p>
            )}
          </section>
        )}

        <section className="dashboard-section">
          <h2>Create article</h2>
          <form action={saveBlogPost} className="admin-business-form">
            <label>Title<input name="title" required minLength={5} maxLength={180}/></label>
            <label>Slug (optional)<input name="slug" placeholder="generated from title"/></label>
            <label>Excerpt<textarea name="excerpt" rows={2} maxLength={320}/></label>
            <label>Article content (Markdown)<textarea name="content_markdown" rows={14} required minLength={30} placeholder={"## Heading\n\nWrite original, fact-checked advice here."}/></label>
            <div className="listing-form-row"><label>Category<input name="category" defaultValue="Pet care"/></label><label>Tags<input name="tags" placeholder="dogs, boarding, travel"/></label></div>
            <label>Cover image URL (HTTPS)<input name="cover_image_url" type="url"/></label>
            <div className="listing-form-row"><label>SEO title<input name="seo_title" maxLength={180}/></label><label>SEO description<input name="seo_description" maxLength={320}/></label></div>
            <label>Initial status<select name="status" defaultValue="draft"><option value="draft">Draft</option>{!isPreview && <option value="published">Publish now</option>}</select></label>
            <button className="admin-approve" type="submit">Save article</button>
          </form>
        </section>

        <section className="dashboard-section">
          <h2>Articles ({posts.length})</h2>
          {error ? <div className="dashboard-alert">Could not load articles. Refresh and check the admin database policy.</div> : posts.length ? (
            <div className="admin-review-list">
              {posts.map((post) => {
                const lockedPublished = isPreview && post.status === "published";
                return (
                  <article className="admin-review-card" key={post.id}>
                    <div className="admin-review-top">
                      <div><span className="provider-location">{post.category} · /blog/{post.slug}</span><h3>{post.title}</h3></div>
                      <span className={"listing-status " + post.status}>{post.status}</span>
                    </div>
                    {post.cover_image_url && <p><a href={post.cover_image_url} target="_blank" rel="noreferrer">Open cover image ↗</a></p>}
                    <p>{post.excerpt}</p>
                    <div className="admin-business-actions">
                      {lockedPublished ? (
                        <span className="dashboard-footnote">Live article locked in Preview; edit in Production Admin.</span>
                      ) : (
                        <Link href={"/admin/blog/" + post.id + "/edit"} className="billing-primary-link">Edit article</Link>
                      )}
                      {!lockedPublished && (post.status === "published" ? (
                        <form action={setBlogStatus}><input type="hidden" name="id" value={post.id}/><input type="hidden" name="status" value="draft"/><button className="admin-suspend">Unpublish</button></form>
                      ) : isPreview ? (
                        <span className="dashboard-footnote">Draft only in Preview</span>
                      ) : (
                        <form action={setBlogStatus}><input type="hidden" name="id" value={post.id}/><input type="hidden" name="status" value="published"/><button className="admin-approve">Publish</button></form>
                      ))}
                      {!lockedPublished && <form action={deleteBlogPost}><input type="hidden" name="id" value={post.id}/><button className="admin-suspend">Delete</button></form>}
                      {post.status === "published" && <Link href={"/blog/" + post.slug} target="_blank">View ↗</Link>}
                    </div>
                  </article>
                );
              })}
            </div>
          ) : (
            <div className="dashboard-empty"><h3>No articles yet</h3><p>Create a new article or import the five Preview sample guides as drafts.</p></div>
          )}
        </section>
      </div>
    </main>
  );
}
