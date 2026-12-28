/** A place's centre from its name, using Photon (free OpenStreetMap search). Pakistan only. */
export async function placeCentre(q: string): Promise<{ lat: number; lng: number } | null> {
  try {
    const res = await fetch(`https://photon.komoot.io/api/?q=${encodeURIComponent(q)}&limit=1&lang=en&bbox=60.8,23.5,77.9,37.2`);
    if (!res.ok) return null;
    const data = (await res.json()) as { features: { geometry: { coordinates: [number, number] } }[] };
    const c = data.features[0]?.geometry.coordinates;
    return c ? { lat: Math.round(c[1] * 1e5) / 1e5, lng: Math.round(c[0] * 1e5) / 1e5 } : null;
  } catch {
    return null; // no internet or the search is down: the area is saved without a centre
  }
}
