"use client";

import { useState } from "react";
import { CircleCheck, Eye, EyeOff, Lightbulb, Pencil, Plus, Tags, X } from "lucide-react";
import { Dropdown } from "@/components/dropdown";
import { CardTitle, LoadState, outlineBtn, portalCard, primaryBtn } from "@/components/portal-ui";
import { api } from "@/lib/api";
import { useApi } from "@/lib/use-api";
import { agoLabel, categoryGroups, errorText, groupIcon, type AdminCategory, type CategoryGroup, type CategoryRequest } from "@/lib/admin-api";
import { cn } from "@/lib/utils";
const input = "h-10 w-full rounded-lg border-2 border-line bg-white px-3 text-[14px] text-ink outline-none focus:border-primary";

export function CategoryManager() {
  const cats = useApi<AdminCategory[]>("/admin/categories");
  const asked = useApi<CategoryRequest[]>("/admin/categories/requests");
  if (!cats.data || !asked.data) {
    return <LoadState error={cats.error ?? asked.error} onRetry={() => { cats.reload(); asked.reload(); }} />;
  }
  return <Manager list={cats.data} onListChange={cats.reload} requests={asked.data} onRequestsChange={asked.reload} />;
}

function Manager({
  list,
  onListChange,
  requests,
  onRequestsChange,
}: {
  list: AdminCategory[];
  onListChange: () => void;
  requests: CategoryRequest[];
  onRequestsChange: () => void;
}) {
  const [editing, setEditing] = useState<string | null>(null);
  /** The new category form; `request` is the vendors' request it answers. */
  const [adding, setAdding] = useState<{ name: string; request?: string } | null>(null);
  const [notice, setNotice] = useState("");

  const groups = categoryGroups.filter((g) => list.some((c) => c.group === g));

  /** Saves the form; returns the message to show under it when it fails. */
  async function save(slug: string | null, name: string, group: CategoryGroup, trade: string): Promise<string | null> {
    const clean = name.trim();
    if (clean.length < 3) return "Name should be at least 3 letters.";
    trade = trade.trim();
    try {
      if (slug) {
        await api(`/admin/categories/${slug}`, { method: "PATCH", body: { name: clean, group, trade } });
        setEditing(null);
        setNotice(`Saved "${clean}".`);
      } else {
        await api("/admin/categories", { method: "POST", body: { name: clean, group, icon: groupIcon[group], trade } });
        if (adding?.request) await closeRequest(adding.request, "done");
        setAdding(null);
        setNotice(`Added "${clean}". Vendors can choose it now; customers see it once you press Show.`);
      }
    } catch (e) {
      return errorText(e);
    }
    onListChange();
    return null;
  }

  async function closeRequest(id: string, state: "done" | "declined") {
    await api(`/admin/categories/requests/${id}`, { method: "POST", body: { state } });
    onRequestsChange();
  }

  async function toggle(c: AdminCategory) {
    try {
      await api(`/admin/categories/${c.slug}`, { method: "PATCH", body: { shown: !c.shown } });
      setNotice(c.shown ? `"${c.name}" is now hidden from the website.` : `"${c.name}" now shows on the website.`);
      onListChange();
    } catch (e) {
      setNotice(errorText(e));
    }
  }

  return (
    <div className="space-y-4">
      {notice && (
        <p role="status" className="flex items-center gap-2 rounded-xl border-2 border-primary/30 bg-mint px-4 py-3 text-[14px] font-semibold text-ink">
          <CircleCheck className="size-5 shrink-0 text-primary" /> {notice}
          <button type="button" onClick={() => setNotice("")} aria-label="Close" className="ml-auto grid size-7 place-items-center rounded-md hover:bg-white"><X className="size-4" /></button>
        </p>
      )}

      <div className="grid gap-4 xl:grid-cols-[1fr_340px]">
        <section className={portalCard}>
          <div className="flex items-center justify-between gap-3 border-b-2 border-line px-4 py-3">
            <CardTitle icon={Tags} title={`${list.length} categories`} subtitle={`${list.filter((c) => c.shown).length} shown on the website`} />
            {!adding && (
              <button type="button" onClick={() => { setAdding({ name: "" }); setEditing(null); }} className={primaryBtn}>
                <Plus className="size-4" /> Add Category
              </button>
            )}
          </div>

          {adding && <CategoryForm key={`add-${adding.name}`} initialName={adding.name} initialGroup={categoryGroups[0]} initialTrade="" onSave={(n, g, t) => save(null, n, g, t)} onCancel={() => setAdding(null)} />}

          {groups.map((g) => (
            <div key={g}>
              <p className="bg-gray-50 px-4 py-2 text-[12px] font-bold uppercase tracking-wide text-ink/70">{g}</p>
              <ul className="divide-y-2 divide-line">
                {list
                  .filter((c) => c.group === g)
                  .map((c) =>
                    editing === c.slug ? (
                      <li key={c.slug}>
                        <CategoryForm initialName={c.name} initialGroup={c.group} initialTrade={c.trade} onSave={(n, gr, t) => save(c.slug, n, gr, t)} onCancel={() => setEditing(null)} />
                      </li>
                    ) : (
                      <li key={c.slug} className={cn("flex flex-wrap items-center gap-3 px-4 py-3", !c.shown && "bg-gray-50/60")}>
                        <div className="min-w-0 flex-1">
                          <p className="flex items-center gap-2 font-bold text-ink">
                            {c.name}
                            {!c.shown && <span className="rounded-full bg-gray-200 px-2 py-0.5 text-[11px] font-bold text-ink/80">Hidden</span>}
                          </p>
                          <p className="text-[13px] text-ink/80">
                            {c.trade && <>Called “{c.trade}” · </>}
                            {c.vendors} vendors · {c.services} services · {c.bookings} bookings
                          </p>
                        </div>
                        <button
                          type="button"
                          onClick={() => toggle(c)}
                          className={cn(outlineBtn, "h-9 px-3")}
                        >
                          {c.shown ? <><EyeOff className="size-4" /> Hide</> : <><Eye className="size-4" /> Show</>}
                        </button>
                        <button type="button" onClick={() => { setEditing(c.slug); setAdding(null); }} aria-label={`Edit ${c.name}`} className={cn(outlineBtn, "h-9 px-3")}>
                          <Pencil className="size-4" /> Edit
                        </button>
                      </li>
                    ),
                  )}
              </ul>
            </div>
          ))}
        </section>

        <aside className="space-y-4">
          <section className={cn(portalCard, "p-4")}>
            <CardTitle icon={Lightbulb} title="Asked For by Vendors" subtitle="Vendors who could not find their service" />
            {requests.length ? (
              <ul className="mt-3 space-y-2">
                {requests.map((r) => (
                  <li key={r.id} className="rounded-xl border-2 border-line p-3">
                    <p className="font-bold text-ink">{r.name}</p>
                    <p className="text-[12px] text-ink/75">
                      {r.askedBy} {r.askedBy === 1 ? "vendor" : "vendors"} asked · last {agoLabel(r.last).toLowerCase()}
                    </p>
                    <div className="mt-2 flex gap-2">
                      <button
                        type="button"
                        onClick={() => {
                          setAdding({ name: r.name, request: r.id });
                          setEditing(null);
                        }}
                        className={cn(primaryBtn, "h-8 px-3 text-[13px]")}
                      >
                        <Plus className="size-3.5" /> Add
                      </button>
                      <button
                        type="button"
                        onClick={() => closeRequest(r.id, "declined").catch((e: unknown) => setNotice(errorText(e)))}
                        className={cn(outlineBtn, "h-8 px-3 text-[13px]")}
                      >
                        Ignore
                      </button>
                    </div>
                  </li>
                ))}
              </ul>
            ) : (
              <p className="mt-3 text-[14px] text-ink/80">No requests right now.</p>
            )}
          </section>
          <p className="rounded-xl bg-gray-50 p-3 text-[13px] text-ink/80">
            Hiding a category does not delete it. Vendors can still choose it and keep their services, but customers cannot find or book those services until you show it again.
          </p>
        </aside>
      </div>
    </div>
  );
}

function CategoryForm({
  initialName,
  initialGroup,
  initialTrade,
  onSave,
  onCancel,
}: {
  initialName: string;
  initialGroup: CategoryGroup;
  initialTrade: string;
  onSave: (name: string, group: CategoryGroup, trade: string) => Promise<string | null>;
  onCancel: () => void;
}) {
  const [name, setName] = useState(initialName);
  const [group, setGroup] = useState<CategoryGroup>(initialGroup);
  const [trade, setTrade] = useState(initialTrade);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  return (
    <div className="space-y-2 border-b-2 border-line bg-mint/40 p-4">
      <div className="grid gap-2 sm:grid-cols-[1fr_1fr_200px]">
        <label className="block">
          <span className="mb-1 block text-[13px] font-bold text-ink">Category name</span>
          <input value={name} onChange={(e) => { setName(e.target.value); setError(""); }} placeholder="Solar panel fitting" className={input} autoFocus />
        </label>
        <label className="block">
          <span className="mb-1 block text-[13px] font-bold text-ink">A vendor in it is called</span>
          <input value={trade} onChange={(e) => setTrade(e.target.value)} maxLength={40} placeholder="Solar technician" className={input} />
        </label>
        <div>
          <span className="mb-1 block text-[13px] font-bold text-ink">Group</span>
          <Dropdown value={group} onChange={(v) => setGroup(v as CategoryGroup)} options={[...categoryGroups]} aria-label="Group" />
        </div>
      </div>
      {error && <p className="text-[13px] font-semibold text-red-700">{error}</p>}
      <div className="flex gap-2">
        <button type="button" onClick={onCancel} className={outlineBtn}>Cancel</button>
        <button
          type="button"
          disabled={busy}
          onClick={async () => {
            setBusy(true);
            setError((await onSave(name, group, trade)) ?? "");
            setBusy(false);
          }}
          className={primaryBtn}
        >
          Save
        </button>
      </div>
    </div>
  );
}
