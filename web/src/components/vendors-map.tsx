"use client";

import { useEffect, useRef, useState } from "react";
import type { LayerGroup, Map as LeafletMap } from "leaflet";
import "leaflet/dist/leaflet.css";
import type { Point } from "@/components/pin-map";
import { cn } from "@/lib/utils";

export type MapVendor = { id: string; name: string; trade: string; rating: number; reviews: number; location: Point };

/** Gujranwala, where the map opens when no vendor has a pin. */
const START: Point = { lat: 32.1617, lng: 74.1883 };

const escape = (t: string) => t.replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);

/**
 * The search results on an OpenStreetMap map: one pin per shop. Tapping a pin shows the
 * name and rating with a link to the profile. `home` marks the customer's own spot, when known.
 */
export function VendorsMap({ vendors, home, className }: { vendors: MapVendor[]; home?: Point | null; className?: string }) {
  const box = useRef<HTMLDivElement>(null);
  const map = useRef<LeafletMap | null>(null);
  const layer = useRef<LayerGroup | null>(null);
  const leaflet = useRef<typeof import("leaflet") | null>(null);
  const [ready, setReady] = useState(false);

  useEffect(() => {
    let gone = false;
    void import("leaflet").then((L) => {
      if (gone || !box.current || map.current) return;
      const m = L.map(box.current, { scrollWheelZoom: false }).setView([START.lat, START.lng], 12);
      L.tileLayer("https://tile.openstreetmap.org/{z}/{x}/{y}.png", {
        maxZoom: 19,
        attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>',
      }).addTo(m);
      m.attributionControl.setPrefix(false); // OpenStreetMap must be credited; Leaflet need not be
      leaflet.current = L;
      layer.current = L.layerGroup().addTo(m);
      map.current = m;
      setReady(true);
    });
    return () => {
      gone = true;
      map.current?.remove();
      map.current = null;
    };
  }, []);

  // Redraws the pins whenever the results change, and fits the map around them.
  useEffect(() => {
    const L = leaflet.current;
    const m = map.current;
    const group = layer.current;
    if (!ready || !L || !m || !group) return;
    group.clearLayers();
    const shop = L.divIcon({
      className: "",
      html: '<span class="block size-7 -translate-y-1/2 rotate-45 rounded-full rounded-br-none border-[3px] border-white bg-primary shadow-lg"></span>',
      iconSize: [28, 28],
      iconAnchor: [14, 28],
      popupAnchor: [0, -26],
    });
    const points: [number, number][] = [];
    for (const v of vendors) {
      points.push([v.location.lat, v.location.lng]);
      L.marker([v.location.lat, v.location.lng], { icon: shop, title: v.name })
        .bindPopup(
          `<a href="/vendors/${encodeURIComponent(v.id)}" style="color:inherit;text-decoration:none">` +
            `<strong style="display:block;font-size:14px">${escape(v.name)}</strong>` +
            `<span style="display:block;font-size:13px;opacity:.8">${escape(v.trade)} · ★ ${v.rating.toFixed(1)} (${v.reviews})</span>` +
            `<span style="display:block;margin-top:4px;font-weight:700;color:var(--color-primary)">View profile →</span></a>`,
        )
        .addTo(group);
    }
    if (home) {
      points.push([home.lat, home.lng]);
      L.circleMarker([home.lat, home.lng], { radius: 9, color: "#ffffff", weight: 3, fillColor: "#2563eb", fillOpacity: 1 })
        .bindTooltip("You")
        .addTo(group);
    }
    if (points.length === 1) m.setView(points[0]!, 15);
    else if (points.length > 1) m.fitBounds(L.latLngBounds(points), { padding: [36, 36], maxZoom: 15 });
  }, [ready, vendors, home]);

  // Leaflet adds its own classes to the inner box, so React must never rewrite its className.
  return (
    <div className={cn("relative z-0 w-full overflow-hidden rounded-2xl border-2 border-line bg-mint", !ready && "animate-pulse", className)}>
      <div ref={box} className="size-full" />
    </div>
  );
}
