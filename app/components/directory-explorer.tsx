"use client";
import {useCallback,useEffect,useMemo,useRef,useState} from "react";
import Link from "next/link";
import {List,Map as MapIcon,Maximize2,Minimize2,PawPrint,Search,SlidersHorizontal} from "lucide-react";
import * as maplibregl from "maplibre-gl";
import type { GeoJSONSource, Map as MapLibreMap, Popup } from "maplibre-gl";
import "maplibre-gl/dist/maplibre-gl.css";
type Listing={id:string;slug:string;name:string;town:string;county:string;petTypes:string[];services:string[];latitude:number;longitude:number;photoUrl:string|null};
type Props={initialLocation:string;initialPet:string;initialService:string;initialSort:string};

export default function DirectoryExplorer({initialLocation,initialPet,initialService,initialSort}:Props){
 const node=useRef<HTMLDivElement>(null),mapRef=useRef<MapLibreMap|null>(null),popup=useRef<Popup|null>(null),itemsRef=useRef<Listing[]>([]);
 const [items,setItems]=useState<Listing[]>([]),[visible,setVisible]=useState<string[]>([]);
 itemsRef.current=items;
 const [location,setLocation]=useState(initialLocation),[pet,setPet]=useState(initialPet||"all"),[service,setService]=useState(initialService||"all");
 const [sort,setSort]=useState(initialSort||"recommended"),[view,setView]=useState<"map"|"list">("map"),[full,setFull]=useState(false),[ready,setReady]=useState(false),[loading,setLoading]=useState(true),[error,setError]=useState("");
 const refresh=useCallback((m:MapLibreMap,data:Listing[])=>{const b=m.getBounds();setVisible(data.filter(x=>b.contains([x.longitude,x.latitude])).map(x=>x.id));},[]);
 const load=useCallback(async()=>{setLoading(true);setError("");try{const p=new URLSearchParams({location,pet,service});const r=await fetch("/api/map-listings?"+p,{cache:"no-store"});if(!r.ok)throw new Error("Unable to load verified listings.");const j=await r.json();setItems(j.listings??[]);}catch(e){setError(e instanceof Error?e.message:"Map listings unavailable.");setItems([]);}finally{setLoading(false);}},[location,pet,service]);
 useEffect(()=>{void load();},[load]);
 useEffect(()=>{
  if(!node.current||mapRef.current)return;
  const m=new maplibregl.Map({container:node.current,style:"https://tiles.openfreemap.org/styles/liberty",bounds:[[-6.5,49.8],[2.1,55.9]],fitBoundsOptions:{padding:40},attributionControl:false,cooperativeGestures:true});
  mapRef.current=m;m.addControl(new maplibregl.NavigationControl({showCompass:true}),"top-right");m.addControl(new maplibregl.AttributionControl({compact:true}),"bottom-right");
  m.on("load",()=>{
   m.addSource("providers",{type:"geojson",data:{type:"FeatureCollection",features:[]},cluster:true,clusterMaxZoom:13,clusterRadius:52});
   m.addLayer({id:"clusters",type:"circle",source:"providers",filter:["has","point_count"],paint:{"circle-color":"#702d3b","circle-radius":["step",["get","point_count"],19,10,23,50,28,100,34],"circle-stroke-width":3,"circle-stroke-color":"#fffaf4"}});
   m.addLayer({id:"cluster-count",type:"symbol",source:"providers",filter:["has","point_count"],layout:{"text-field":["get","point_count_abbreviated"],"text-size":12},paint:{"text-color":"#fff"}});
   m.addLayer({id:"single-points",type:"circle",source:"providers",filter:["!",["has","point_count"]],paint:{"circle-color":"#702d3b","circle-radius":9,"circle-stroke-width":3,"circle-stroke-color":"#fffaf4"}});
   m.on("click","clusters",e=>{const f=m.queryRenderedFeatures(e.point,{layers:["clusters"]})[0],id=f?.properties?.cluster_id;if(id!==undefined)(m.getSource("providers") as GeoJSONSource).getClusterExpansionZoom(Number(id)).then(z=>m.easeTo({center:(f.geometry as GeoJSON.Point).coordinates as [number,number],zoom:z})).catch(()=>{});});
   m.on("click","single-points",e=>{
    const f=m.queryRenderedFeatures(e.point,{layers:["single-points"]})[0],item=itemsRef.current.find(x=>x.id===f?.properties?.id);if(!item)return;
    const el=document.createElement("div");el.className="pawstay-map-popup";
    if(item.photoUrl){const img=document.createElement("img");img.src=item.photoUrl;img.alt=item.name;img.loading="lazy";el.appendChild(img);}else{const blank=document.createElement("div");blank.className="map-popup-no-photo";blank.textContent="Business photo not supplied";el.appendChild(blank);}
    const title=document.createElement("strong");title.textContent=item.name;el.appendChild(title);
    const place=document.createElement("span");place.textContent=item.town+", "+item.county;el.appendChild(place);
    const tags=document.createElement("small");tags.textContent=[...item.services,...item.petTypes].join(" · ");el.appendChild(tags);
    const a=document.createElement("a");a.href="/providers/"+encodeURIComponent(item.slug);a.textContent="View details";el.appendChild(a);
    popup.current?.remove();popup.current=new maplibregl.Popup({closeButton:true,offset:14,maxWidth:"270px"}).setLngLat((f.geometry as GeoJSON.Point).coordinates as [number,number]).setDOMContent(el).addTo(m);
   });
   ["clusters","single-points"].forEach(layer=>{m.on("mouseenter",layer,()=>m.getCanvas().style.cursor="pointer");m.on("mouseleave",layer,()=>m.getCanvas().style.cursor="");});
   m.on("moveend",()=>refresh(m,itemsRef.current));setReady(true);
  });
  return()=>{popup.current?.remove();m.remove();mapRef.current=null;};
 // map created once; GeoJSON updates in the next effect
 // eslint-disable-next-line react-hooks/exhaustive-deps
 },[]);
 useEffect(()=>{const m=mapRef.current;if(!m||!ready)return;const features=items.map(x=>({type:"Feature" as const,geometry:{type:"Point" as const,coordinates:[x.longitude,x.latitude]},properties:{id:x.id}}));(m.getSource("providers") as GeoJSONSource|undefined)?.setData({type:"FeatureCollection",features});refresh(m,items);},[items,ready,refresh]);
 useEffect(()=>{const m=mapRef.current;if(!m)return;const t=window.setTimeout(()=>m.resize(),150);return()=>window.clearTimeout(t);},[view,full]);
 const visibleItems=useMemo(()=>items.filter(x=>visible.includes(x.id)).sort((a,b)=>sort==="town"?a.town.localeCompare(b.town):a.name.localeCompare(b.name)),[items,visible,sort]);
 function submit(e:React.FormEvent){e.preventDefault();const p=new URLSearchParams({location,pet,service,sort});window.history.replaceState(null,"","/search?"+p);void load();}
 return <section className={"directory-explorer "+(full?"map-fullscreen":"")}>
 <aside className={"explorer-sidebar "+(view==="map"?"mobile-sheet":"")}><form className="explorer-filters" onSubmit={submit}>
 <div className="explorer-filter-heading"><div><span className="eyebrow">PAWSTAY DIRECTORY</span><h2>Find a happy stay</h2></div><SlidersHorizontal size={18}/></div>
 <label>LOCATION<input value={location} onChange={e=>setLocation(e.target.value)} placeholder="Town, city or postcode"/></label>
 <div className="explorer-filter-row"><label>PET TYPE<select value={pet} onChange={e=>setPet(e.target.value)}><option value="all">All pets</option><option value="dogs">Dogs</option><option value="cats">Cats</option><option value="other pets">Other pets</option></select></label>
 <label>BOARDING TYPE<select value={service} onChange={e=>setService(e.target.value)}><option value="all">All services</option><option value="kennels">Kennels</option><option value="home boarding">Home boarding</option><option value="cattery">Cattery</option><option value="small pet boarding">Small pet boarding</option></select></label></div>
 <button className="explorer-search-button"><Search size={16}/> Update search</button></form>
 <div className="explorer-results-heading"><div><span className="eyebrow">CURRENT MAP AREA</span><h3>{loading?"Loading…":visibleItems.length+" places in view"}</h3></div><select value={sort} onChange={e=>setSort(e.target.value)} aria-label="Sort results"><option value="recommended">Name</option><option value="town">Town</option></select></div>
 <div className="explorer-results-list">{error&&<p className="explorer-empty">{error}</p>}{!loading&&!error&&!visibleItems.length&&<div className="explorer-empty"><PawPrint size={24}/><strong>No verified providers in this map area yet.</strong><span>Only approved businesses with saved coordinates appear here. Demo listings are not mapped.</span></div>}
 {visibleItems.map(x=><article className="explorer-listing" key={x.id}>{x.photoUrl?<img src={x.photoUrl} alt="" loading="lazy"/>:<div className="explorer-listing-placeholder"><PawPrint size={20}/></div>}<div><span>{x.town}, {x.county}</span><strong>{x.name}</strong><small>{x.services.join(" · ")}</small><Link href={"/providers/"+x.slug}>View details</Link></div></article>)}</div></aside>
 <div className="explorer-map-column"><div className="explorer-map-toolbar"><div className="explorer-view-toggle"><button type="button" className={view==="map"?"active":""} onClick={()=>setView("map")}><MapIcon size={14}/> Map</button><button type="button" className={view==="list"?"active":""} onClick={()=>setView("list")}><List size={14}/> List</button></div>
 <button className="explorer-fullscreen" type="button" onClick={()=>setFull(v=>!v)}>{full?<Minimize2 size={15}/>:<Maximize2 size={15}/>} {full?"Exit full screen":"Full screen"}</button></div>
 <div className={"explorer-map-wrap "+(view==="list"?"map-hidden":"")}><div ref={node} className="explorer-map"/>{!ready&&<div className="map-loading">Preparing England map…</div>}<div className="map-count-legend"><span className="map-legend-dot"/> Verified mapped providers · {items.length}</div></div>
 {view==="list"&&<div className="explorer-list-view">{visibleItems.map(x=><Link key={x.id} href={"/providers/"+x.slug}>{x.name}<span>{x.town}</span></Link>)}</div>}
 <p className="map-attribution-note">Map data © OpenStreetMap contributors · Map style © OpenFreeMap</p></div>
 <div className="mobile-map-toggle"><button type="button" onClick={()=>setView(v=>v==="map"?"list":"map")}>{view==="map"?<List size={16}/>:<MapIcon size={16}/>} {view==="map"?"Show results":"Show map"}</button></div></section>;
}