import Link from "next/link";
import { notFound } from "next/navigation";
import { requireAdminAal2 } from "@/lib/supabase/admin";
import { saveAdCampaign } from "@/app/admin/content-actions";

export const metadata = { title: "Edit campaign | PawStay Admin", robots: { index: false, follow: false } };

type Campaign = {
  id: string; campaign_name: string; advertiser_name: string; image_url: string;
  destination_url: string; placement: string; status: "draft" | "active" | "paused" | "ended";
  starts_at: string | null; ends_at: string | null; alt_text: string;
};
const placements = [
  ["home_hero", "Homepage hero"], ["home_between_sections", "Homepage section"],
  ["directory_sidebar", "Directory sidebar"], ["search_results", "Search results"],
  ["blog_sidebar", "Blog sidebar"], ["blog_inline", "Inside blog article"], ["site_footer", "Site footer"]
];

const toLocalDateTime = (value: string | null) => value
  ? new Date(value).toISOString().slice(0, 16)
  : "";

export default async function EditAdCampaignPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const { supabase } = await requireAdminAal2();
  const { data, error } = await supabase.from("ad_campaigns")
    .select("id,campaign_name,advertiser_name,image_url,destination_url,placement,status,starts_at,ends_at,alt_text")
    .eq("id", id).maybeSingle();
  if (error || !data) notFound();
  const campaign = data as Campaign;

  return <main className="dashboard-page admin-page">
    <header className="directory-header"><Link className="brand" href="/">pawstay<span className="brand-period">.</span></Link><nav className="admin-header-actions"><Link href="/admin">Admin</Link><Link href="/admin/ads">Back to ad manager</Link></nav></header>
    <div className="dashboard-wrap admin-wrap">
      <div className="dashboard-heading"><div><span className="eyebrow">REVENUE & PARTNERSHIPS</span><h1>Edit <em>campaign.</em></h1><p>Update the creative, destination, placement or campaign schedule.</p></div></div>
      <section className="dashboard-section">
        <form action={saveAdCampaign} className="admin-business-form">
          <input type="hidden" name="id" value={campaign.id}/>
          <label>Campaign name<input name="campaign_name" required maxLength={160} defaultValue={campaign.campaign_name}/></label>
          <label>Advertiser name<input name="advertiser_name" required maxLength={160} defaultValue={campaign.advertiser_name}/></label>
          <div className="listing-form-row"><label>Banner image URL (HTTPS)<input name="image_url" type="url" required defaultValue={campaign.image_url}/></label><label>Destination URL (HTTPS)<input name="destination_url" type="url" required defaultValue={campaign.destination_url}/></label></div>
          <label>Placement<select name="placement" defaultValue={campaign.placement}>{placements.map(([value,label])=><option key={value} value={value}>{label}</option>)}</select></label>
          <div className="listing-form-row"><label>Start<input name="starts_at" type="datetime-local" defaultValue={toLocalDateTime(campaign.starts_at)}/></label><label>End<input name="ends_at" type="datetime-local" defaultValue={toLocalDateTime(campaign.ends_at)}/></label><label>Status<select name="status" defaultValue={campaign.status}><option value="draft">Draft</option><option value="active">Active</option><option value="paused">Paused</option><option value="ended">Ended</option></select></label></div>
          <label>Image alt text<input name="alt_text" maxLength={250} defaultValue={campaign.alt_text}/></label>
          <button className="admin-approve" type="submit">Save campaign changes</button>
        </form>
      </section>
    </div>
  </main>;
}
