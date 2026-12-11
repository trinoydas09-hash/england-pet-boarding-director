import { NextRequest, NextResponse } from "next/server";
import { createSupabaseServerClient } from "@/lib/supabase/server";
export const dynamic = "force-dynamic";

type MapRow = { id:string; slug:string; business_name:string; town:string; county:string; pet_types:string[]|null; services:string[]|null; latitude:number; longitude:number; photo_url:string|null };
const clean = (value:string|null) => (value??"").trim().replace(/[%,_()"]/g,"").slice(0,100);

export async function GET(request:NextRequest) {
 const supabase=await createSupabaseServerClient();
 if(!supabase)return NextResponse.json({listings:[],totalCount:0});
 const params=request.nextUrl.searchParams, location=clean(params.get("location")), pet=clean(params.get("pet")).toLowerCase(), service=clean(params.get("service")).toLowerCase();
 let query=supabase.from("provider_listings").select("id,slug,business_name,town,county,pet_types,services,latitude,longitude,photo_url",{count:"exact"})
  .eq("status","published").eq("is_verified",true).not("latitude","is",null).not("longitude","is",null);
 if(location)query=query.or(`town.ilike.%${location}%,county.ilike.%${location}%,postcode_area.ilike.%${location}%`);
 if(pet&&pet!=="all")query=query.contains("pet_types",[pet==="other pets"?"Other pets":pet[0].toUpperCase()+pet.slice(1)]);
 const serviceValues:Record<string,string>={kennels:"Kennels","home boarding":"Home boarding",cattery:"Cattery","small pet boarding":"Small pet boarding"};
 if(serviceValues[service])query=query.contains("services",[serviceValues[service]]);
 const first=await query.range(0,999);
 if(first.error)return NextResponse.json({listings:[],error:"Unable to load map listings."},{status:503});
 const totalCount=first.count??0;
 if(totalCount>10000)return NextResponse.json({listings:[],totalCount,error:"More than 10,000 mapped providers match. Narrow your filters to keep the map responsive."},{status:413});
 const rows:MapRow[]=(first.data??[]) as MapRow[];
 for(let offset=1000;offset<totalCount;offset+=1000){
  const page=await query.range(offset,Math.min(offset+999,totalCount-1));
  if(page.error)return NextResponse.json({listings:[],error:"Unable to load all map listings."},{status:503});
  rows.push(...((page.data??[]) as MapRow[]));
 }
 const listings=rows.filter(r=>Number.isFinite(r.latitude)&&Number.isFinite(r.longitude)&&r.latitude>=49.8&&r.latitude<=55.9&&r.longitude>=-6.5&&r.longitude<=2.1)
  .map(r=>({id:r.id,slug:r.slug,name:r.business_name,town:r.town,county:r.county,petTypes:r.pet_types??[],services:r.services??[],latitude:r.latitude,longitude:r.longitude,photoUrl:r.photo_url}));
 return NextResponse.json({listings,totalCount:listings.length},{headers:{"Cache-Control":"private, max-age=20, stale-while-revalidate=40"}});
}