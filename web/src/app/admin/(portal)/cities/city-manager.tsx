"use client";

import { useState } from "react";
import { Building2, Check, CircleCheck, Eye, EyeOff, Loader2, MapPin, Pencil, Plus } from "lucide-react";
import { Dropdown } from "@/components/dropdown";
import { LoadState, outlineBtn, portalCard, primaryBtn } from "@/components/portal-ui";
import { api } from "@/lib/api";
import { useApi } from "@/lib/use-api";
import { cityStateValue, errorText, type AdminCity, type CityState } from "@/lib/admin-api";
import { placeCentre } from "@/lib/geocode";
import { cn } from "@/lib/utils";

const stateStyle: Record<CityState, string> = {
  Live: "bg-mint text-primary",
  "Coming soon": "bg-blue-50 text-blue-800",
  Paused: "bg-gray-100 text-ink/80",
};

const stateHelp: Record<CityState, string> = {
  Live: "Customers can search and book here.",
  "Coming soon": "Vendors can sign up. Customers see “Coming soon”.",
  Paused: "Hidden from everyone. Existing bookings are not touched.",
};

const inputCls = "h-10 w-full rounded-lg border-2 border-line bg-white px-3 text-[14px] text-ink outline-none focus:border-primary";
const clean = (s: string) => s.trim().replace(/\s+/g, " ");

/** Sends a change; every change answers with the whole list. Throws the message on failure. */
type Send = (method: "POST" | "PATCH", path: string, body: object, msg: string) => Promise<void>;

export function CityManager() {
  const { data, error, reload } = useApi<AdminCity[]>("/admin/cities");
  if (!data) return <LoadState error={error} onRetry={reload} />;
  return <Manager initial={data} />;
}

function Manager({ initial }: { initial: AdminCity[] }) {
  const [cities, setCities] = useState(initial);
  const [selected, setSelected] = useState(initial[0]?.name ?? "");
  const [notice, setNotice] = useState("");
  const [adding, setAdding] = useState(false);
  const [newCity, setNewCity] = useState("");
  const [cityError, setCityError] = useState("");

  const city = cities.find((c) => c.name === selected);

  const send: Send = async (method, path, body, msg) => {
    try {
      setCities(await api<AdminCity[]>(`/admin/${path}`, { method, body }));
      setNotice(msg);
    } catch (e) {
      throw new Error(errorText(e));
    }
  };

  async function addCity() {
    const name = clean(newCity);
    if (name.length < 3) return setCityError("Enter the city name.");
    if (cities.some((c) => c.name.toLowerCase() === name.toLowerCase())) return setCityError("This city is already in the list.");
    try {
      await send("POST", "cities", { name }, `${name} added as “Coming soon”. Add its areas, then make it live.`);
    } catch (e) {
      return setCityError(errorText(e));
    }
    setSelected(name);
    setNewCity("");
    setAdding(false);
  }

  return (
    <div className="grid gap-4 xl:grid-cols-[320px_1fr]">
      {/* Cities */}
      <section className={cn(portalCard, "h-fit min-w-0")}>
        <div className="flex items-center justify-between border-b-2 border-line px-4 py-3">
          <p className="font-extrabold text-ink">{cities.length} cities</p>
          {!adding && (
            <button type="button" onClick={() => setAdding(true)} className={cn(primaryBtn, "h-9 px-3")}>
              <Plus className="size-4" /> Add City
            </button>
          )}
        </div>
        {adding && (
          <div className="space-y-2 border-b-2 border-line bg-mint/40 p-3">
            <input value={newCity} onChange={(e) => { setNewCity(e.target.value); setCityError(""); }} placeholder="City name, e.g. Faisalabad" aria-label="City name" className={inputCls} />
            {cityError && <p className="text-[13px] font-semibold text-red-700">{cityError}</p>}
            <div className="flex gap-2">
              <button type="button" onClick={() => { setAdding(false); setCityError(""); }} className={cn(outlineBtn, "h-9 px-3")}>Cancel</button>
              <button type="button" onClick={addCity} className={cn(primaryBtn, "h-9 px-3")}>Add</button>
            </div>
          </div>
        )}
        <ul className="divide-y divide-line">
          {cities.map((c) => {
            const live = c.areas.filter((a) => !a.hidden);
            return (
              <li key={c.id}>
                <button
                  type="button"
                  onClick={() => { setSelected(c.name); setNotice(""); requestAnimationFrame(() => { if (window.innerWidth < 1280) document.getElementById("city-detail")?.scrollIntoView({ behavior: "smooth", block: "start" }); }); }}
                  className={cn("flex w-full items-center gap-3 px-4 py-3 text-left transition hover:bg-mint/50", selected === c.name && "bg-mint/70")}
                >
                  <span className="grid size-9 shrink-0 place-items-center rounded-xl bg-white text-primary ring-2 ring-primary/15"><Building2 className="size-[18px]" /></span>
                  <span className="min-w-0 flex-1">
                    <span className="block font-bold text-ink">{c.name}</span>
                    <span className="block text-[13px] text-ink/80">
                      {live.length} areas · {c.areas.reduce((s, a) => s + a.vendors, 0)} vendors
                    </span>
                  </span>
                  <span className={cn("rounded-full px-2 py-0.5 text-[12px] font-bold", stateStyle[c.state])}>{c.state}</span>
                </button>
              </li>
            );
          })}
        </ul>
      </section>

      {/* Areas of the selected city */}
      {city && <CityAreas key={city.id} city={city} notice={notice} send={send} onRenamed={setSelected} />}
    </div>
  );
}

function CityAreas({ city, notice, send, onRenamed }: { city: AdminCity; notice: string; send: Send; onRenamed: (name: string) => void }) {
  const [newArea, setNewArea] = useState("");
  const [renaming, setRenaming] = useState<string | null>(null);
  const [placing, setPlacing] = useState<string | null>(null);
  const [error, setError] = useState("");
  const [editing, setEditing] = useState<string | null>(null);
  const [editName, setEditName] = useState("");

  const visible = city.areas.filter((a) => !a.hidden).length;

  /** Runs a change; true when it saved. */
  async function run(...args: Parameters<Send>) {
    setError("");
    try {
      await send(...args);
      return true;
    } catch (e) {
      setError(errorText(e));
      return false;
    }
  }

  function setState(state: string) {
    const s = state as CityState;
    if (s === "Live" && visible === 0) return setError("Add at least one area before making the city live.");
    return run("PATCH", `cities/${city.id}`, { state: cityStateValue[s] }, `${city.name} is now ${s.toLowerCase()}.`);
  }

  async function addArea() {
    const name = clean(newArea);
    if (name.length < 3) return setError("Enter the area name.");
    if (city.areas.some((a) => a.name.toLowerCase() === name.toLowerCase())) return setError("This area is already in the list.");
    setPlacing("new");
    // Its centre on the map, so "near me" search and job distances work in it.
    const centre = await placeCentre(`${name}, ${city.name}`);
    const msg = centre ? `${name} added to ${city.name} and placed on the map.` : `${name} added to ${city.name}. It was not found on the map: press “Find on map” to try again.`;
    if (await run("POST", `cities/${city.id}/areas`, centre ? { name, centre } : { name }, msg)) setNewArea("");
    setPlacing(null);
  }

  async function findOnMap(id: string, name: string) {
    setPlacing(id);
    const centre = await placeCentre(`${name}, ${city.name}`);
    if (centre) await run("PATCH", `areas/${id}`, { centre }, `${name} is now on the map.`);
    else setError(`Could not find ${name} on the map. Check the spelling, or rename it to the name OpenStreetMap uses.`);
    setPlacing(null);
  }

  async function renameCity() {
    const name = clean(renaming ?? "");
    if (name.length < 3) return setError("Enter the city name.");
    if (name === city.name) return setRenaming(null);
    if (await run("PATCH", `cities/${city.id}`, { name }, `Renamed to ${name}.`)) {
      setRenaming(null);
      onRenamed(name);
    }
  }

  async function rename(id: string) {
    const name = clean(editName);
    if (name.length < 3) return setError("Enter the area name.");
    if (city.areas.some((a) => a.id !== id && a.name.toLowerCase() === name.toLowerCase())) return setError("This area is already in the list.");
    if (await run("PATCH", `areas/${id}`, { name }, `Renamed to ${name}. Vendors in it moved too.`)) setEditing(null);
  }

  return (
    <section id="city-detail" className={cn(portalCard, "min-w-0 scroll-mt-20 p-4 md:p-5")}>
      <div className="flex flex-wrap items-start gap-3">
        <div className="min-w-0 flex-1">
          {renaming !== null ? (
            <span className="flex max-w-md gap-2">
              <input value={renaming} onChange={(e) => { setRenaming(e.target.value); setError(""); }} onKeyDown={(e) => e.key === "Enter" && renameCity()} aria-label="City name" className={cn(inputCls, "h-9")} autoFocus />
              <button type="button" onClick={renameCity} className={cn(primaryBtn, "h-9 px-3")}>Save</button>
              <button type="button" onClick={() => { setRenaming(null); setError(""); }} className={cn(outlineBtn, "h-9 px-3")}>Cancel</button>
            </span>
          ) : (
            <h2 className="flex items-center gap-1 text-[20px] font-extrabold text-ink">
              {city.name}
              <button type="button" onClick={() => setRenaming(city.name)} aria-label={`Rename ${city.name}`} className="grid size-8 place-items-center rounded-lg text-ink/60 hover:bg-mint hover:text-primary">
                <Pencil className="size-4" />
              </button>
            </h2>
          )}
          <p className="text-[13px] text-ink/80">{stateHelp[city.state]}</p>
        </div>
        <div className="w-[180px]">
          <Dropdown value={city.state} onChange={setState} options={["Live", "Coming soon", "Paused"]} aria-label="City status" />
        </div>
      </div>

      {notice && (
        <p role="status" className="mt-3 flex items-center gap-1.5 text-[14px] font-semibold text-primary">
          <CircleCheck className="size-4" /> {notice}
        </p>
      )}

      <div className="mt-4 flex flex-col gap-2 sm:flex-row">
        <input
          value={newArea}
          onChange={(e) => { setNewArea(e.target.value); setError(""); }}
          onKeyDown={(e) => e.key === "Enter" && addArea()}
          placeholder={`New area in ${city.name}`}
          aria-label="New area"
          className={inputCls}
        />
        <button type="button" onClick={addArea} disabled={placing === "new"} className={cn(primaryBtn, "shrink-0 disabled:opacity-60")}>
          {placing === "new" ? <Loader2 className="size-4 animate-spin" /> : <Plus className="size-4" />} Add Area
        </button>
      </div>
      {error && <p className="mt-2 text-[13px] font-semibold text-red-700">{error}</p>}

      {city.areas.length === 0 ? (
        <div className="mt-4 flex flex-col items-center gap-2 rounded-xl border-2 border-dashed border-line p-8 text-center">
          <MapPin className="size-6 text-ink/50" />
          <p className="text-[14px] text-ink/80">No areas yet. Add the first one above.</p>
        </div>
      ) : (
        <div className="mt-4 overflow-x-auto">
          <table className="w-full min-w-[560px] text-left text-[14px]">
            <thead>
              <tr className="text-[12px] uppercase tracking-wide text-ink/70">
                <th className="px-3 py-2 font-bold">Area</th>
                <th className="px-3 py-2 font-bold">Vendors</th>
                <th className="px-3 py-2 font-bold">Customers</th>
                <th className="px-3 py-2 font-bold">Shown</th>
                <th className="px-3 py-2 font-bold">On map</th>
                <th className="px-3 py-2" />
              </tr>
            </thead>
            <tbody>
              {city.areas.map((a) => (
                <tr key={a.id} className={cn("whitespace-nowrap border-t border-line", a.hidden && "bg-gray-50")}>
                  <td className="px-3 py-2.5">
                    {editing === a.id ? (
                      <span className="flex gap-2">
                        <input value={editName} onChange={(e) => { setEditName(e.target.value); setError(""); }} aria-label="Area name" className={cn(inputCls, "h-9")} />
                        <button type="button" onClick={() => rename(a.id)} className={cn(primaryBtn, "h-9 px-3")}>Save</button>
                        <button type="button" onClick={() => { setEditing(null); setError(""); }} className={cn(outlineBtn, "h-9 px-3")}>Cancel</button>
                      </span>
                    ) : (
                      <span className={cn("font-bold", a.hidden ? "text-ink/60" : "text-ink")}>{a.name}</span>
                    )}
                  </td>
                  <td className="px-3 py-2.5 text-ink">{a.vendors}</td>
                  <td className="px-3 py-2.5 text-ink">{a.customers}</td>
                  <td className="px-3 py-2.5">
                    <span className={cn("rounded-full px-2 py-0.5 text-[12px] font-bold", a.hidden ? "bg-gray-200 text-ink/80" : "bg-mint text-primary")}>{a.hidden ? "Hidden" : "Shown"}</span>
                  </td>
                  <td className="px-3 py-2.5">
                    {a.onMap ? (
                      <span className="inline-flex items-center gap-1 text-[13px] font-semibold text-primary"><Check className="size-4" /> Yes</span>
                    ) : (
                      <button type="button" disabled={placing === a.id} onClick={() => findOnMap(a.id, a.name)} className={cn(outlineBtn, "h-8 px-2.5 text-[13px] disabled:opacity-60")}>
                        {placing === a.id ? <Loader2 className="size-3.5 animate-spin" /> : <MapPin className="size-3.5" />} Find on map
                      </button>
                    )}
                  </td>
                  <td className="px-3 py-2.5 text-right">
                    {editing !== a.id && (
                      <span className="inline-flex gap-1">
                        <button type="button" onClick={() => { setEditing(a.id); setEditName(a.name); }} aria-label={`Rename ${a.name}`} className="grid size-8 place-items-center rounded-lg text-ink/60 hover:bg-mint hover:text-primary">
                          <Pencil className="size-4" />
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            if (!a.hidden && city.state === "Live" && visible === 1) return setError("A live city needs at least one shown area.");
                            return run(
                              "PATCH",
                              `areas/${a.id}`,
                              { hidden: !a.hidden },
                              a.hidden ? `${a.name} is shown again.` : `${a.name} is hidden. Its vendors stay, but customers cannot pick it.`,
                            );
                          }}
                          aria-label={a.hidden ? `Show ${a.name}` : `Hide ${a.name}`}
                          className="grid size-8 place-items-center rounded-lg text-ink/60 hover:bg-mint hover:text-primary"
                        >
                          {a.hidden ? <Eye className="size-4" /> : <EyeOff className="size-4" />}
                        </button>
                      </span>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
      <p className="mt-3 rounded-lg bg-gray-50 p-3 text-[13px] text-ink/80">
        Areas are never deleted, so old bookings keep their address. Hide an area instead. An area “On map” is used to find professionals near customers and to show how far jobs are.
      </p>
    </section>
  );
}
