"use server";

import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { createSupabaseServerClient } from "@/lib/supabase/server";

const get=(form:FormData,key:string)=>String(form.get(key)??"").trim();
const allowedPets=["Dogs","Cats","Other pets"];
const allowedServices=["Kennels","Home boarding","Cattery","Small pet boarding","Pet hotel","Dog boarding","Cat boarding"];
function slugify(value:string){return value.toLowerCase().normalize("NFKD").replace(/[\u0300-\u036f]/g,"").replace(/[^a-z0-9]+/g,"-").replace(/^-|-$/g,"").slice(0,65)||"pet-boarding";}
function validUrl(value:string){if(!value)return true;try{return ["http:","https:"].includes(new URL(value).protocol)}catch{return false}}
function parse(form:FormData){
 const business_name=get(form,"business_name"),town=get(form,"town"),county=get(form,"county");
 const description=get(form,"description"),postcode_area=get(form,"postcode_area").toUpperCase();
 const full_postcode=get(form,"full_postcode").toUpperCase(),public_address=get(form,"public_address");
 const phone=get(form,"phone"),contact_email=get(form,"contact_email").toLowerCase(),website_url=get(form,"website_url");
 const licence_number=get(form,"licence_number"),licensing_council=get(form,"licensing_council"),licence_evidence_url=get(form,"licence_evidence_url");
 const photo_url=get(form,"photo_url");
 const gallery=get(form,"gallery_photo_urls").split(/[\n,]+/).map(v=>v.trim()).filter(Boolean).slice(0,8);
 const facebook=get(form,"facebook_url"),instagram=get(form,"instagram_url");
 const pet_types=form.getAll("pet_types").filter((v):v is string=>typeof v==="string"&&allowedPets.includes(v));
 const services=form.getAll("services").filter((v):v is string=>typeof v==="string"&&allowedServices.includes(v));
 const amenities=get(form,"amenities").split(",").map(v=>v.trim()).filter(Boolean).slice(0,12);
 const priceRaw=get(form,"price_from"),price=priceRaw?Number(priceRaw):null;
 const latRaw=get(form,"latitude"),lngRaw=get(form,"longitude"),latitude=latRaw?Number(latRaw):null,longitude=lngRaw?Number(lngRaw):null;
 if(business_name.length<2||business_name.length>160||!town||!county||!pet_types.length||!services.length) return {error:"required" as const};
 if(description.length>5000||town.length>100||county.length>100||postcode_area.length>12||full_postcode.length>16||public_address.length>300||phone.length>40||contact_email.length>254||licence_number.length>120||licensing_council.length>160) return {error:"length" as const};
 if(contact_email&&!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(contact_email))return {error:"email" as const};
 if([website_url,licence_evidence_url,photo_url,facebook,instagram,...gallery].some(v=>!validUrl(v)))return {error:"url" as const};
 if((latRaw&&!lngRaw)||(!latRaw&&lngRaw)||(latitude!==null&&(!Number.isFinite(latitude)||latitude<49.8||latitude>55.9))||(longitude!==null&&(!Number.isFinite(longitude)||longitude< -6.5||longitude>2.1)))return {error:"coordinates" as const};
 if(price!==null&&(!Number.isFinite(price)||price<0||price>100000))return {error:"price" as const};
 return {value:{business_name,town,county,description,postcode_area,full_postcode,public_address,phone,contact_email,website_url,licence_number,licensing_council,licence_evidence_url,photo_url,gallery,facebook,instagram,pet_types,services,amenities,price,latitude,longitude}};
}
async function requireAdmin(){
 const supabase=await createSupabaseServerClient();if(!supabase)redirect("/admin/login");
 const {data:{user}}=await supabase.auth.getUser();if(!user||user.app_metadata?.role!=="admin")redirect("/admin/login");
 return {supabase,user};
}
export async function saveAdminBusiness(formData:FormData){
 const {supabase,user}=await requireAdmin();
 const id=get(formData,"listing_id");
 const parsed=parse(formData);
 if("error" in parsed)redirect(id?"/admin/businesses/"+id+"/edit?error="+parsed.error:"/admin/businesses/new?error="+parsed.error);
 const v=parsed.value;
 const payload={
  business_name:v.business_name,town:v.town,county:v.county,description:v.description,postcode_area:v.postcode_area,
  full_postcode:v.full_postcode||null,public_address:v.public_address||null,phone:v.phone||null,contact_email:v.contact_email||null,
  website_url:v.website_url||null,licence_number:v.licence_number||null,licensing_council:v.licensing_council||null,
  licence_evidence_url:v.licence_evidence_url||null,photo_url:v.photo_url||null,pet_types:v.pet_types,services:v.services,
  amenities:v.amenities,price_from:v.price,latitude:v.latitude,longitude:v.longitude,
  social_links:Object.fromEntries([["Facebook",v.facebook],["Instagram",v.instagram]].filter(([,url])=>url)),
  status:"draft" as const,is_verified:false,verification_status:"pending",verification_reviewed_at:null,
  verification_reviewed_by:null,verification_notes:"Admin content update. Fresh verification review required.",licence_checked_at:null,
  updated_at:new Date().toISOString()
 };
 let listingId=id;
 let previousVerification:string|null=null;
 let previousEvidence:string|null=null;
 if(id){
  const {data:previous,error:previousError}=await supabase.from("provider_listings").select("verification_status,licence_evidence_url").eq("id",id).maybeSingle();
  if(previousError||!previous)redirect("/admin/businesses?error=not-found");
  previousVerification=previous.verification_status;
  previousEvidence=previous.licence_evidence_url;
  const {data,error}=await supabase.from("provider_listings").update(payload).eq("id",id).select("id").maybeSingle();
  if(error||!data)redirect("/admin/businesses/"+id+"/edit?error=save");
 }else{
  const slug=slugify(v.business_name)+"-"+crypto.randomUUID().slice(0,8);
  const {data,error}=await supabase.from("provider_listings").insert({...payload,owner_id:user.id,slug}).select("id").single();
  if(error||!data)redirect("/admin/businesses/new?error=save");
  listingId=data.id;
 }
 if(id){
  await supabase.from("provider_listing_photos").delete().eq("listing_id",id);
 }
 const {error:deletePhotosError}=await supabase.from("provider_listing_photos").delete().eq("listing_id",listingId);
 if(deletePhotosError)redirect("/admin/businesses/"+listingId+"/edit?error=photos");
 if(v.gallery.length){
  const {error}=await supabase.from("provider_listing_photos").insert(v.gallery.map((photo_url,index)=>({listing_id:listingId,photo_url,sort_order:index+1,alt_text:v.business_name+" gallery photo"})));
  if(error)redirect("/admin/businesses/"+listingId+"/edit?error=photos");
 }
 if(id){
  const {error:eventError}=await supabase.from("provider_verification_events").insert({
   listing_id:listingId,actor_user_id:user.id,previous_status:previousVerification??"pending",
   new_status:"pending",evidence_reference:previousEvidence,notes:"Admin edited business information. Listing returned to draft and requires a fresh verification review."
  });
  if(eventError)redirect("/admin/businesses/"+listingId+"/edit?error=history");
 }
 await supabase.from("audit_logs").insert({
  actor_user_id:user.id,action:id?"business.updated_requires_review":"business.created_as_draft",
  entity_type:"provider_listing",entity_id:listingId,
  details:{business_name:v.business_name,town:v.town,county:v.county,verification_reset:true}
 });
 revalidatePath("/admin");revalidatePath("/admin/businesses");revalidatePath("/admin/providers");
 revalidatePath("/search");revalidatePath("/sitemap.xml");
 redirect("/admin/businesses?updated=1");
}
export async function suspendAdminBusiness(formData:FormData){
 const {supabase,user}=await requireAdmin();
 const id=get(formData,"listing_id"),notes=get(formData,"notes");
 if(!id||notes.length<10||notes.length>3000)redirect("/admin/businesses?error=notes");
 const {data:previous}=await supabase.from("provider_listings").select("verification_status,licence_evidence_url").eq("id",id).maybeSingle();
 if(!previous)redirect("/admin/businesses?error=not-found");
 const {data,error}=await supabase.from("provider_listings").update({
  status:"suspended",is_verified:false,verification_status:"needs_review",
  verification_reviewed_at:new Date().toISOString(),verification_reviewed_by:user.id,
  verification_notes:notes,updated_at:new Date().toISOString()
 }).eq("id",id).select("id,slug,business_name").maybeSingle();
 if(error||!data)redirect("/admin/businesses?error=suspend");
 const {error:eventError}=await supabase.from("provider_verification_events").insert({
  listing_id:id,actor_user_id:user.id,previous_status:previous.verification_status,
  new_status:"needs_review",evidence_reference:previous.licence_evidence_url,notes
 });
 if(eventError)redirect("/admin/businesses?error=history");
 await supabase.from("audit_logs").insert({actor_user_id:user.id,action:"business.suspended",entity_type:"provider_listing",entity_id:id,details:{business_name:data.business_name,notes}});
 revalidatePath("/admin");revalidatePath("/admin/businesses");revalidatePath("/search");revalidatePath("/providers/"+data.slug);
 redirect("/admin/businesses?updated=1");
}
