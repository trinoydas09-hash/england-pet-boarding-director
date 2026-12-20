"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import Image from "next/image";
import { List, Map as MapIcon, Maximize2, Minimize2, PawPrint, Search, SlidersHorizontal, RotateCw } from "lucide-react";
import * as maplibregl from "maplibre-gl";
import type { GeoJSONSource, Map as MapLibreMap, Popup } from "maplibre-gl";
import "maplibre-gl/dist/maplibre-gl.css";

// MapLibre GL JS v6 requires an explicit worker URL when bundled by Next.js.
maplibregl.setWorkerUrl(new URL("maplibre-gl/dist/maplibre-gl-worker.mjs", import.meta.url).toString());

type Listing = { id: string; slug: string; name: string; town: string; county: string; postcodeArea: string | null; fullPostcode: string | null; petTypes: string[]; services: string[]; amenities: string[]; priceFrom: number | null; latitude: number | null; longitude: number | null; photoUrl: string | null; address?: string | null };
type Props = { initialLocation: string; initialPet: string; initialService: string; initialSort: string };
const MAP_STYLE = "https://tiles.openfreemap.org/styles/liberty";

export default function DirectoryExplorer({ initialLocation, initialPet, initialService, initialSort }: Props) {
  const node = useRef<HTMLDivElement>(null);
  const mapRef = useRef<MapLibreMap | null>(null);
  const popup = useRef<Popup | null>(null);
  const itemsRef = useRef<Listing[]>([]);
  const [items, setItems] = useState<Listing[]>([]);
  const [mapItems, setMapItems] = useState<Listing[]>([]);
  const [totalCount, setTotalCount] = useState(0);
  const [visible, setVisible] = useState<string[]>([]);
  itemsRef.current = mapItems;
  const [location, setLocation] = useState(initialLocation);
  const [pet, setPet] = useState(initialPet || "all");
  const [service, setService] = useState(initialService || "all");
  const [facility, setFacility] = useState("");
  const [licence, setLicence] = useState("all");
  const [minPrice, setMinPrice] = useState("");
  const [maxPrice, setMaxPrice] = useState("");
  const [page, setPage] = useState(1);
  const pageSize = 8;
  const [sort, setSort] = useState(initialSort || "recommended");
  const [view, setView] = useState<"map" | "list">("map");
  const [full, setFull] = useState(false);
  const [ready, setReady] = useState(false);
  const [mapError, setMapError] = useState("");
  const [mapAttempt, setMapAttempt] = useState(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const refresh = useCallback((m: MapLibreMap, data: Listing[]) => {
    const bounds = m.getBounds();
    setVisible(data.filter((x) => x.longitude !== null && x.latitude !== null && bounds.contains([x.longitude, x.latitude])).map((x) => x.id));
  }, []);

  const load = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const params = new URLSearchParams({ location, pet, service, facility, licence, minPrice, maxPrice, sort, page: String(page) });
      const mapParams = new URLSearchParams({ location, pet, service, facility, licence, minPrice, maxPrice });
      const [searchResponse, mapResponse] = await Promise.all([
        fetch("/api/search-listings?" + params, { cache: "no-store" }),
        fetch("/api/map-listings?" + mapParams, { cache: "no-store" }),
      ]);
      if (!searchResponse.ok || !mapResponse.ok) throw new Error("Unable to load verified listings. Please try again.");
      const [searchData, mapData] = await Promise.all([searchResponse.json(), mapResponse.json()]);
      setItems(Array.isArray(searchData.listings) ? searchData.listings : []);
      setTotalCount(Number(searchData.totalCount) || 0);
      setMapItems(Array.isArray(mapData.listings) ? mapData.listings : []);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Verified listings are temporarily unavailable.");
      setItems([]);
      setMapItems([]);
      setTotalCount(0);
    } finally {
      setLoading(false);
    }
  }, [location, pet, service, facility, licence, minPrice, maxPrice, sort, page]);

  useEffect(() => {
    const timeout = window.setTimeout(() => { void load(); }, 300);
    return () => window.clearTimeout(timeout);
  }, [load]);

  useEffect(() => {
    const container = node.current;
    if (!container) return;

    let styleReady = false;
    setReady(false);
    setMapError("");

    let map: MapLibreMap;
    try {
      map = new maplibregl.Map({
        container,
        style: MAP_STYLE,
        center: [-2.5, 53.1],
        zoom: 5.15,
        minZoom: 4,
        maxZoom: 17,
        maxBounds: [[-8.5, 49.2], [3.5, 57.5]],
        attributionControl: false,
        cooperativeGestures: true,
        renderWorldCopies: false,
      });
    } catch {
      setMapError("The England map could not be started in this browser.");
      return;
    }

    mapRef.current = map;
    map.addControl(new maplibregl.NavigationControl({ showCompass: true }), "top-right");
    map.addControl(new maplibregl.AttributionControl({ compact: true }), "bottom-right");

    const handleMapError = (event: maplibregl.ErrorEvent) => {
      // Ignore later tile hiccups after the style has rendered; they should not hide a usable map.
      if (!styleReady) {
        const message = event.error?.message || "The map style or map tiles could not be loaded.";
        setMapError(message);
      }
    };

    map.on("error", handleMapError);
    const timeoutId = window.setTimeout(() => {
      if (!styleReady) setMapError("The map is taking too long to load. Check your connection and retry.");
    }, 20000);

    map.once("load", () => {
      styleReady = true;
      window.clearTimeout(timeoutId);
      setMapError("");
      map.addSource("providers", {
        type: "geojson",
        data: { type: "FeatureCollection", features: [] },
        cluster: true,
        clusterMaxZoom: 13,
        clusterRadius: 52,
      });
      map.addLayer({
        id: "clusters", type: "circle", source: "providers", filter: ["has", "point_count"],
        paint: { "circle-color": "#702d3b", "circle-radius": ["step", ["get", "point_count"], 19, 10, 23, 50, 28, 100, 34], "circle-stroke-width": 3, "circle-stroke-color": "#fffaf4" },
      });
      map.addLayer({
        id: "cluster-count", type: "symbol", source: "providers", filter: ["has", "point_count"],
        layout: { "text-field": ["get", "point_count_abbreviated"], "text-size": 12 },
        paint: { "text-color": "#fff" },
      });
      map.addLayer({
        id: "single-points", type: "circle", source: "providers", filter: ["!", ["has", "point_count"]],
        paint: { "circle-color": "#702d3b", "circle-radius": 9, "circle-stroke-width": 3, "circle-stroke-color": "#fffaf4" },
      });

      map.on("click", "clusters", (event) => {
        const feature = map.queryRenderedFeatures(event.point, { layers: ["clusters"] })[0];
        const clusterId = feature?.properties?.cluster_id;
        if (clusterId !== undefined) {
          (map.getSource("providers") as GeoJSONSource).getClusterExpansionZoom(Number(clusterId))
            .then((zoom) => map.easeTo({ center: (feature.geometry as GeoJSON.Point).coordinates as [number, number], zoom }))
            .catch(() => undefined);
        }
      });

      map.on("click", "single-points", (event) => {
        const feature = map.queryRenderedFeatures(event.point, { layers: ["single-points"] })[0];
        const item = itemsRef.current.find((entry) => entry.id === feature?.properties?.id);
        if (!item) return;
        const element = document.createElement("div");
        element.className = "pawstay-map-popup";
        if (item.photoUrl) {
          const img = document.createElement("img");
          img.src = item.photoUrl;
          img.alt = item.name;
          img.loading = "lazy";
          element.appendChild(img);
        } else {
          const blank = document.createElement("div");
          blank.className = "map-popup-no-photo";
          blank.textContent = "Business photo not supplied";
          element.appendChild(blank);
        }
        const title = document.createElement("strong");
        title.textContent = item.name;
        element.appendChild(title);
        const place = document.createElement("span");
        place.textContent = item.town + ", " + item.county;
        element.appendChild(place);
        const tags = document.createElement("small");
        tags.textContent = [...item.services, ...item.petTypes].join(" · ");
        element.appendChild(tags);
        const anchor = document.createElement("a");
        anchor.href = "/providers/" + encodeURIComponent(item.slug);
        anchor.textContent = "View details";
        element.appendChild(anchor);
        popup.current?.remove();
        popup.current = new maplibregl.Popup({ closeButton: true, offset: 14, maxWidth: "270px" })
          .setLngLat((feature.geometry as GeoJSON.Point).coordinates as [number, number])
          .setDOMContent(element).addTo(map);
      });

      ["clusters", "single-points"].forEach((layer) => {
        map.on("mouseenter", layer, () => { map.getCanvas().style.cursor = "pointer"; });
        map.on("mouseleave", layer, () => { map.getCanvas().style.cursor = ""; });
      });
      map.on("moveend", () => { refresh(map, itemsRef.current); setPage(1); });
      setReady(true);
    });

    return () => {
      window.clearTimeout(timeoutId);
      map.off("error", handleMapError);
      popup.current?.remove();
      popup.current = null;
      map.remove();
      if (mapRef.current === map) mapRef.current = null;
    };
  }, [mapAttempt, refresh]);

  useEffect(() => {
    const map = mapRef.current;
    if (!map || !ready) return;
    const features = mapItems.map((item) => ({
      type: "Feature" as const,
      geometry: { type: "Point" as const, coordinates: [item.longitude as number, item.latitude as number] },
      properties: { id: item.id },
    }));
    (map.getSource("providers") as GeoJSONSource | undefined)?.setData({ type: "FeatureCollection", features });
    refresh(map, mapItems);
  }, [mapItems, ready, refresh]);

  useEffect(() => {
    const map = mapRef.current;
    if (!map || !ready) return;
    const id = window.setTimeout(() => map.resize(), 180);
    return () => window.clearTimeout(id);
  }, [view, full, ready]);

  const visibleItems = useMemo(
    () => items.filter((item) => item.latitude === null || item.longitude === null || visible.includes(item.id)),
    [items, visible],
  );
  const pageCount = Math.max(1, Math.ceil(totalCount / pageSize));
  const pagedItems = visibleItems;
  useEffect(() => { if (page > pageCount) setPage(pageCount); }, [page, pageCount]);

  function submit(event: React.FormEvent) {
    event.preventDefault();
    setPage(1);
    const params = new URLSearchParams({ location, pet, service, sort, facility, licence, minPrice, maxPrice });
    window.history.replaceState(null, "", "/search?" + params);
  }

  return (
    <section className={"directory-explorer " + (full ? "map-fullscreen" : "")}>
      <aside className={"explorer-sidebar " + (view === "map" ? "mobile-sheet" : "")}>
        <form className="explorer-filters" onSubmit={submit}>
          <div className="explorer-filter-heading"><div><span className="eyebrow">PAWSTAY DIRECTORY</span><h2>Find a happy stay</h2></div><SlidersHorizontal size={18} /></div>
          <label>LOCATION<input value={location} onChange={(event) => setLocation(event.target.value)} placeholder="Town, city or postcode" /></label>
          <div className="explorer-filter-row">
            <label>PET TYPE<select value={pet} onChange={(event) => setPet(event.target.value)}><option value="all">All pets</option><option value="dogs">Dogs</option><option value="cats">Cats</option><option value="other pets">Other pets</option></select></label>
            <label>BOARDING TYPE<select value={service} onChange={(event) => setService(event.target.value)}><option value="all">All services</option><option value="kennels">Kennels</option><option value="home boarding">Home boarding</option><option value="cattery">Cattery</option><option value="small pet boarding">Small pet boarding</option><option value="pet hotel">Pet hotel</option><option value="dog boarding">Dog boarding</option><option value="cat boarding">Cat boarding</option></select></label>
          </div>
          <label>FACILITIES<input value={facility} onChange={(event) => setFacility(event.target.value)} placeholder="e.g. Secure garden"/></label>
          <div className="explorer-filter-row">
            <label>MIN PRICE (£)<input type="number" min="0" step="0.01" value={minPrice} onChange={(event) => setMinPrice(event.target.value)} placeholder="Any"/></label>
            <label>MAX PRICE (£)<input type="number" min="0" step="0.01" value={maxPrice} onChange={(event) => setMaxPrice(event.target.value)} placeholder="Any"/></label>
          </div>
          <label>LICENCE INFORMATION<select value={licence} onChange={(event) => setLicence(event.target.value)}><option value="all">All verified providers</option><option value="details">Licence details supplied</option><option value="reviewed">Licence information reviewed</option></select></label>
          <button className="explorer-search-button"><Search size={16} /> Update search</button>
        </form>
        <div className="explorer-results-heading"><div><span className="eyebrow">VERIFIED SEARCH RESULTS</span><h3>{loading ? "Loading…" : totalCount + " businesses found"}</h3></div><select value={sort} onChange={(event) => { setSort(event.target.value); setPage(1); }} aria-label="Sort results"><option value="recommended">Name</option><option value="town">Town</option><option value="price-low">Price: low to high</option><option value="price-high">Price: high to low</option></select></div>
        <div className="explorer-results-list">
          {error && <p className="explorer-empty">{error}</p>}
          {!loading && !error && !visibleItems.length && <div className="explorer-empty"><PawPrint size={24} /><strong>{totalCount ? "No mapped businesses in this map area." : "No verified providers match these filters yet."}</strong><span>Businesses without map coordinates can still appear in search results. Only approved businesses with real coordinates appear as map markers.</span></div>}
          {pagedItems.map((item) => <article className="explorer-listing" key={item.id}>{item.photoUrl ? <Image src={item.photoUrl} alt={item.name} width={152} height={152} unoptimized /> : <div className="explorer-listing-placeholder"><PawPrint size={20} /></div>}<div><span>{item.town}, {item.county}</span><strong>{item.name}</strong><small>{item.services.join(" · ")}{item.priceFrom !== null ? " · From £" + Number(item.priceFrom).toFixed(2) : ""}</small><Link href={"/providers/" + item.slug}>View details</Link></div></article>)}
          {totalCount > pageSize && <div className="explorer-pagination"><button type="button" disabled={page <= 1} onClick={() => setPage((value) => Math.max(1, value - 1))}>Previous</button><span>Page {page} of {pageCount}</span><button type="button" disabled={page >= pageCount} onClick={() => setPage((value) => Math.min(pageCount, value + 1))}>Next</button></div>}
        </div>
      </aside>
      <div className="explorer-map-column">
        <div className="explorer-map-toolbar">
          <div className="explorer-view-toggle"><button type="button" className={view === "map" ? "active" : ""} onClick={() => setView("map")}><MapIcon size={14} /> Map</button><button type="button" className={view === "list" ? "active" : ""} onClick={() => setView("list")}><List size={14} /> List</button></div>
          <button className="explorer-fullscreen" type="button" onClick={() => setFull((value) => !value)}>{full ? <Minimize2 size={15} /> : <Maximize2 size={15} />} {full ? "Exit full screen" : "Full screen"}</button>
        </div>
        <div className={"explorer-map-wrap " + (view === "list" ? "map-hidden" : "")}>
          <div ref={node} className="explorer-map" aria-label="Interactive map of England" />
          {!ready && !mapError && <div className="map-loading" role="status">Preparing England map…</div>}
          {mapError && <div className="map-error" role="alert"><strong>England map unavailable</strong><span>{mapError}</span><button type="button" onClick={() => { setMapError(""); setMapAttempt((value) => value + 1); }}><RotateCw size={14} /> Retry map</button></div>}
          {ready && <div className="map-count-legend"><span className="map-legend-dot" /> Verified mapped providers · {mapItems.length}</div>}
        </div>
        {view === "list" && <div className="explorer-list-view">{pagedItems.map((item) => <Link key={item.id} href={"/providers/" + item.slug}>{item.name}<span>{item.town}</span></Link>)}{visibleItems.length > pageSize && <div className="explorer-pagination"><button type="button" disabled={page <= 1} onClick={() => setPage((value) => Math.max(1, value - 1))}>Previous</button><span>Page {page} of {pageCount}</span><button type="button" disabled={page >= pageCount} onClick={() => setPage((value) => Math.min(pageCount, value + 1))}>Next</button></div>}</div>}
        <p className="map-attribution-note">Map data © OpenStreetMap contributors · Map style © OpenFreeMap</p>
      </div>
      <div className="mobile-map-toggle"><button type="button" onClick={() => setView((value) => value === "map" ? "list" : "map")}>{view === "map" ? <List size={16} /> : <MapIcon size={16} />} {view === "map" ? "Show results" : "Show map"}</button></div>
    </section>
  );
}
