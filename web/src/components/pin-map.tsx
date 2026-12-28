"use client";

import { useEffect, useId, useRef, useState } from "react";
import type { Circle, Map as LeafletMap, Marker } from "leaflet";
import "leaflet/dist/leaflet.css";
import { Crosshair, Loader2, MapPin, Search, X } from "lucide-react";
import { cn } from "@/lib/utils";

export type Point = { lat: number; lng: number };

/** Gujranwala, where the map opens when no pin is set yet. */
const START: Point = { lat: 32.1617, lng: 74.1883 };
const round = (n: number) => Math.round(n * 1e5) / 1e5; // about 1 metre
/** "My location" keeps listening this long for a better GPS reading... */
const LOCATE_MS = 12_000;
/** ...and stops early once a reading is this good (metres). */
const GOOD_M = 25;
/** Worse than this, the person is asked to drag the pin to their door. */
const ROUGH_M = 100;

type Props = {
  value: Point | null;
  /** A place to show, such as "Satellite Town, Gujranwala": the map moves there when it changes (the pin stays). */
  focus?: string;
  /** Given: the person can place, drag and remove the pin. Left out: the map only shows it. */
  onChange?: (point: Point | null) => void;
  className?: string;
};

type Place = { label: string; point: Point };

/** Gujranwala and around (about 25 km), searched first so local places come before same-named ones elsewhere. */
const NEAR_BOX = [START.lng - 0.28, START.lat - 0.24, START.lng + 0.28, START.lat + 0.24].join(",");
const PAKISTAN_BOX = "60.8,23.5,77.9,37.2";

/**
 * Places matching what someone types, from Photon: a free search over OpenStreetMap data that
 * allows search-as-you-type. Places near Gujranwala first, then the rest of Pakistan.
 */
async function findPlaces(q: string, signal?: AbortSignal): Promise<Place[]> {
  const one = async (box: string) => {
    const res = await fetch(`https://photon.komoot.io/api/?q=${encodeURIComponent(q)}&limit=5&lang=en&bbox=${box}`, { signal });
    if (!res.ok) throw new Error("search failed");
    const data = (await res.json()) as {
      features: { geometry: { coordinates: [number, number] }; properties: Record<string, string | undefined> }[];
    };
    return data.features.map(({ geometry, properties }) => ({
      label: labelOf(properties),
      point: { lat: round(geometry.coordinates[1]), lng: round(geometry.coordinates[0]) },
    }));
  };
  const [near, all] = await Promise.all([one(NEAR_BOX), one(PAKISTAN_BOX)]);
  const seen = new Set<string>();
  return [...near, ...all].filter((p) => !seen.has(p.label) && !!seen.add(p.label)).slice(0, 5);
}

/** "House 7 Street 4, Satellite Town, Gujranwala" from a Photon place, without repeats. */
function labelOf(p: Record<string, string | undefined>) {
  const street = [p.housenumber, p.street].filter(Boolean).join(" ");
  return [p.name, street, p.district, p.city ?? p.county].filter((x, i, all): x is string => !!x && all.indexOf(x) === i).join(", ");
}

/** The address of a spot on the map (Photon's free reverse search), or null when nothing is known there. */
async function addressAt(point: Point): Promise<string | null> {
  const res = await fetch(`https://photon.komoot.io/reverse?lat=${point.lat}&lon=${point.lng}&lang=en&limit=1`);
  if (!res.ok) return null;
  const data = (await res.json()) as { features: { properties: Record<string, string | undefined> }[] };
  const p = data.features[0]?.properties;
  return p ? labelOf(p) || null : null;
}

/**
 * A map from OpenStreetMap (free, no key) with one pin, drawn with Leaflet.
 * Editing: tap the map or drag the pin, use the phone's location, or type an address and pick it.
 */
export function PinMap({ value, focus, onChange, className }: Props) {
  const box = useRef<HTMLDivElement>(null);
  const map = useRef<LeafletMap | null>(null);
  const pin = useRef<Marker | null>(null);
  /** How sure "My location" is: a shaded circle around the pin, hidden once the person moves the pin. */
  const circle = useRef<Circle | null>(null);
  const watch = useRef<number | null>(null);
  const [ready, setReady] = useState(false);
  const [busy, setBusy] = useState(false);
  const [note, setNote] = useState("");
  const [query, setQuery] = useState("");
  const [places, setPlaces] = useState<Place[]>([]);
  const [open, setOpen] = useState(false);
  const listId = useId();
  // The area the form opened with: the map only follows it when there is no pin yet.
  const firstFocus = useRef(focus);
  const hasPin = useRef(!!value);
  const editable = !!onChange;

  /** The pin was placed by the person: save it, and write that spot's address in the box. */
  const placed = useRef<(p: Point, hint?: string) => void>(() => {});
  useEffect(() => {
    placed.current = (p: Point, hint?: string) => {
      onChange?.(p);
      if (!hint) circle.current?.remove(); // moved by hand: the circle no longer applies
      setOpen(false);
      setPlaces([]);
      void addressAt(p)
        .then((address) => {
          if (!address) return;
          setQuery(address);
          setNote(hint ?? "The address is the nearest named place to your pin. The pin is your exact spot.");
        })
        .catch(() => {});
    };
    hasPin.current = !!value;
  });

  // Leaflet needs the browser, so it loads once the page is on screen.
  useEffect(() => {
    let gone = false;
    void import("leaflet").then((L) => {
      if (gone || !box.current || map.current) return;
      const m = L.map(box.current, { scrollWheelZoom: false, attributionControl: true }).setView([START.lat, START.lng], 13);
      L.tileLayer("https://tile.openstreetmap.org/{z}/{x}/{y}.png", {
        maxZoom: 19,
        attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>',
      }).addTo(m);
      m.attributionControl.setPrefix(false); // OpenStreetMap must be credited; Leaflet need not be
      const icon = L.divIcon({
        className: "",
        html: '<span class="block size-8 -translate-y-1/2 rounded-full rounded-br-none rotate-45 border-[3px] border-white bg-primary shadow-lg"></span>',
        iconSize: [32, 32],
        iconAnchor: [16, 32],
      });
      const marker = L.marker([START.lat, START.lng], { icon, draggable: editable, keyboard: editable });
      marker.on("dragend", () => {
        const p = marker.getLatLng();
        placed.current({ lat: round(p.lat), lng: round(p.lng) });
      });
      if (editable) m.on("click", (e) => placed.current({ lat: round(e.latlng.lat), lng: round(e.latlng.lng) }));
      circle.current = L.circle([START.lat, START.lng], { radius: 0, color: "#15803d", weight: 1, fillOpacity: 0.12, interactive: false });
      map.current = m;
      pin.current = marker;
      setReady(true);
    });
    return () => {
      gone = true;
      if (watch.current !== null) navigator.geolocation.clearWatch(watch.current);
      map.current?.remove();
      map.current = null;
      pin.current = null;
      circle.current = null;
    };
  }, [editable]);

  // Keeps the pin where the value says.
  useEffect(() => {
    const m = map.current;
    const marker = pin.current;
    if (!ready || !m || !marker) return;
    if (value) {
      marker.setLatLng([value.lat, value.lng]).addTo(m);
      if (!m.getBounds().pad(-0.2).contains([value.lat, value.lng])) m.setView([value.lat, value.lng], Math.max(m.getZoom(), 16));
    } else {
      marker.remove();
    }
  }, [ready, value]);

  /**
   * The phone's location. The first reading is often rough (Wi-Fi or mobile towers), so it keeps
   * listening for up to 12 seconds and keeps the most accurate one, stopping early once it is within 25 m.
   * The pin and a circle showing how sure it is move as readings come in.
   */
  function locateMe() {
    if (!navigator.geolocation) return setNote("This device cannot share its location. Tap the map instead.");
    if (watch.current !== null) return; // already looking
    setBusy(true);
    setNote("Finding you… Stay still for a few seconds.");
    let best: GeolocationCoordinates | null = null;

    const show = (c: GeolocationCoordinates) => {
      const m = map.current;
      if (!m) return;
      circle.current?.setLatLng([c.latitude, c.longitude]).setRadius(c.accuracy).addTo(m);
      pin.current?.setLatLng([c.latitude, c.longitude]).addTo(m);
      m.setView([c.latitude, c.longitude], c.accuracy > 500 ? 14 : c.accuracy > ROUGH_M ? 16 : 17);
    };
    const finish = () => {
      if (watch.current !== null) navigator.geolocation.clearWatch(watch.current);
      watch.current = null;
      clearTimeout(timer);
      setBusy(false);
      if (!best) return setNote("Could not find your location. Tap the map to place the pin.");
      const metres = Math.round(best.accuracy);
      const hint =
        metres <= ROUGH_M
          ? `Found you, within about ${metres} m. Drag the pin if it is not on your door.`
          : `Your location is only roughly known (about ${metres} m), as on most computers. Drag the pin to your exact home.`;
      setNote(hint);
      placed.current({ lat: round(best.latitude), lng: round(best.longitude) }, hint);
    };
    const timer = setTimeout(finish, LOCATE_MS);

    watch.current = navigator.geolocation.watchPosition(
      ({ coords }) => {
        if (best && coords.accuracy >= best.accuracy) return;
        best = coords;
        show(coords);
        if (coords.accuracy <= GOOD_M) finish();
      },
      (err) => {
        if (best) return finish();
        if (watch.current !== null) navigator.geolocation.clearWatch(watch.current);
        watch.current = null;
        clearTimeout(timer);
        setBusy(false);
        setNote(err.code === err.PERMISSION_DENIED ? "Location is not allowed for this site. Allow it in the browser, or tap the map." : "Could not find your location. Tap the map to place the pin.");
      },
      { enableHighAccuracy: true, maximumAge: 0, timeout: LOCATE_MS },
    );
  }

  // While typing an address: suggestions under the box, and the map moves to the best match.
  useEffect(() => {
    const q = query.trim();
    if (q.length < 3 || !open) return;
    const stop = new AbortController();
    const t = setTimeout(() => {
      findPlaces(q, stop.signal)
        .then((found) => {
          setPlaces(found);
          setNote(found.length ? "" : "Place not found. Try a nearby landmark, or tap the map.");
          if (found[0]) map.current?.setView([found[0].point.lat, found[0].point.lng], 16);
        })
        .catch(() => !stop.signal.aborted && setNote("Search is not working right now. Tap the map instead."));
    }, 600);
    return () => {
      clearTimeout(t);
      stop.abort();
    };
  }, [query, open]);

  // A new area in the form: the map moves there, so the person only has to tap their street.
  useEffect(() => {
    const q = focus?.trim();
    if (!ready || !q || q.length < 3) return;
    if (focus === firstFocus.current && hasPin.current) return; // keep showing the saved pin
    const stop = new AbortController();
    const t = setTimeout(() => {
      findPlaces(q, stop.signal)
        .then(([best]) => best && map.current?.setView([best.point.lat, best.point.lng], 15))
        .catch(() => {});
    }, 700);
    return () => {
      clearTimeout(t);
      stop.abort();
    };
  }, [focus, ready]);

  /** A suggestion picked: the pin goes there, ready to be dragged to the exact door. */
  function pick(place: Place) {
    onChange?.(place.point);
    map.current?.setView([place.point.lat, place.point.lng], 17);
    setQuery(place.label);
    setOpen(false);
    setPlaces([]);
    setNote("Pin placed. Drag it to your exact door if needed.");
  }

  return (
    <div className={className}>
      {editable && (
        <div className="mb-2 flex flex-wrap gap-2">
          <div className="relative min-w-0 basis-full sm:basis-0 sm:flex-1">
            <Search className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-ink/50" aria-hidden />
            <input
              value={query}
              onChange={(e) => {
                setQuery(e.target.value);
                setOpen(true);
              }}
              onKeyDown={(e) => {
                if (e.key === "Enter") {
                  e.preventDefault();
                  if (places[0]) pick(places[0]);
                }
                if (e.key === "Escape") setOpen(false);
              }}
              onBlur={() => setTimeout(() => setOpen(false), 150)}
              placeholder="Type your address or a landmark"
              aria-label="Search an address on the map"
              aria-expanded={open && places.length > 0}
              aria-controls={listId}
              aria-autocomplete="list"
              role="combobox"
              className="h-10 w-full rounded-lg border-2 border-line bg-white pr-3 pl-9 text-[14px] text-ink outline-none focus:border-primary"
            />
            {open && places.length > 0 && (
              <ul id={listId} role="listbox" className="absolute top-full right-0 left-0 z-[1000] mt-1 overflow-hidden rounded-lg border-2 border-line bg-white shadow-lg">
                {places.map((p) => (
                  <li key={`${p.point.lat},${p.point.lng},${p.label}`} role="option" aria-selected={false}>
                    <button
                      type="button"
                      onMouseDown={(e) => e.preventDefault()}
                      onClick={() => pick(p)}
                      className="flex w-full items-start gap-2 px-3 py-2 text-left text-[14px] text-ink hover:bg-mint"
                    >
                      <MapPin className="mt-0.5 size-4 shrink-0 text-primary" aria-hidden /> {p.label}
                    </button>
                  </li>
                ))}
              </ul>
            )}
          </div>
          <button
            type="button"
            onClick={locateMe}
            disabled={busy}
            className="inline-flex h-10 items-center gap-1.5 rounded-lg border-2 border-primary px-3 text-[14px] font-semibold text-primary transition hover:bg-primary/5 disabled:opacity-60"
          >
            {busy ? <Loader2 className="size-4 animate-spin" /> : <Crosshair className="size-4" />} {busy ? "Finding you…" : "My location"}
          </button>
          {value && (
            <button
              type="button"
              onClick={() => {
                onChange?.(null);
                circle.current?.remove();
                setQuery("");
              }}
              className="inline-flex h-10 items-center gap-1.5 rounded-lg border-2 border-line px-3 text-[14px] font-semibold text-ink/80 transition hover:border-danger hover:text-danger"
            >
              <X className="size-4" /> Remove pin
            </button>
          )}
        </div>
      )}
      {/* Leaflet adds its own classes to the inner box, so React must never rewrite its className. */}
      <div className={cn("relative z-0 h-72 w-full overflow-hidden rounded-xl border-2 border-line bg-mint", !ready && "animate-pulse")}>
        <div ref={box} className="size-full" />
      </div>
      {editable && (
        <p className={cn("mt-1.5 text-[13px]", note ? "font-semibold text-ink" : "text-ink/70")}>
          {note || (value ? "Drag the pin to move it." : "Tap the map where you are, or use My location.")}
        </p>
      )}
    </div>
  );
}

