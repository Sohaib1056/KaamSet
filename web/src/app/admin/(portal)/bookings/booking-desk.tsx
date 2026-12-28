"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { AlertTriangle, BellRing, Ban, CalendarDays, CircleCheck, Flag, MapPin, Search, Wallet } from "lucide-react";
import { Dropdown } from "@/components/dropdown";
import { LoadState, outlineBtn, portalCard, primaryBtn } from "@/components/portal-ui";
import { StatusBadge } from "@/components/ui";
import { api } from "@/lib/api";
import { useApi } from "@/lib/use-api";
import { whenLabel } from "@/lib/bookings";
import { adminCancelReasons, errorText, stampLabel, type AdminBooking } from "@/lib/admin-api";
import { cn, formatPKR } from "@/lib/utils";

type Tab = "all" | "active" | "attention" | "done" | "cancelled";

const needsLook = (b: AdminBooking) => Boolean(b.note && b.status !== "Cancelled") || Boolean(b.complaint) || (b.status === "Completed" && b.cash === false);

export function BookingDesk() {
  const { data, error, reload } = useApi<AdminBooking[]>("/admin/bookings");
  if (!data) return <LoadState error={error} onRetry={reload} />;
  return <Desk initial={data} />;
}

function Desk({ initial }: { initial: AdminBooking[] }) {
  const params = useSearchParams();
  const [list, setList] = useState(initial);
  const areas = [...new Set(initial.map((b) => b.area))].sort();
  const [tab, setTab] = useState<Tab>("all");
  const [q, setQ] = useState("");
  const [area, setArea] = useState("all");
  const asked = params.get("open");
  const [openId, setOpenId] = useState((initial.find((b) => b.id === asked || String(b.number) === asked) ?? initial[0])?.id);

  const tabs: { id: Tab; label: string; test: (b: AdminBooking) => boolean }[] = [
    { id: "all", label: "All", test: () => true },
    { id: "active", label: "Active", test: (b) => ["Requested", "Confirmed", "In progress"].includes(b.status) },
    { id: "attention", label: "Needs a look", test: needsLook },
    { id: "done", label: "Done", test: (b) => b.status === "Completed" },
    { id: "cancelled", label: "Cancelled", test: (b) => b.status === "Cancelled" },
  ];

  const rows = useMemo(() => {
    const t = tabs.find((x) => x.id === tab)!;
    const s = q.trim().toLowerCase();
    return list.filter(
      (b) => t.test(b) && (area === "all" || b.area === area) && (!s || [b.id, b.customer, b.vendor, b.service].some((x) => x.toLowerCase().includes(s))),
    );
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [list, tab, q, area]);

  const open = list.find((b) => b.id === openId);
  const update = (next: AdminBooking) => setList((all) => all.map((b) => (b.id === next.id ? next : b)));

  const done = list.filter((b) => b.status === "Completed");
  const cash = done.filter((b) => b.cash).reduce((s, b) => s + (b.price ?? 0), 0);

  return (
    <div className="space-y-4">
      <div className="grid grid-cols-2 gap-3 md:grid-cols-4">
        {[
          { label: "Active now", value: list.filter((b) => ["Requested", "Confirmed", "In progress"].includes(b.status)).length },
          { label: "Needs a look", value: list.filter(needsLook).length, warn: true },
          { label: "Done", value: done.length },
          { label: "Cash recorded", value: formatPKR(cash) },
        ].map((s) => (
          <div key={s.label} className={cn(portalCard, "p-3")}>
            <p className="text-[13px] font-bold text-ink/75">{s.label}</p>
            <p className={cn("text-[24px] font-extrabold", s.warn && Number(s.value) > 0 ? "text-amber-700" : "text-ink")}>{s.value}</p>
          </div>
        ))}
      </div>

      <div className="grid gap-4 xl:grid-cols-[1fr_400px]">
        <section className={portalCard}>
          <div className="flex flex-wrap gap-2 border-b-2 border-line p-3" role="tablist">
            {tabs.map((t) => {
              const n = list.filter(t.test).length;
              return (
                <button
                  key={t.id}
                  role="tab"
                  aria-selected={tab === t.id}
                  onClick={() => setTab(t.id)}
                  className={cn(
                    "inline-flex h-9 items-center gap-1.5 rounded-full border-2 px-3 text-[14px] font-bold transition",
                    tab === t.id ? "border-primary bg-primary text-white" : "border-line bg-white text-ink hover:border-primary/40",
                  )}
                >
                  {t.label} <span className={cn("rounded-full px-1.5 text-[12px]", tab === t.id ? "bg-white/20" : "bg-gray-100")}>{n}</span>
                </button>
              );
            })}
          </div>
          <div className="flex flex-col gap-2 border-b-2 border-line p-3 md:flex-row">
            <div className="relative flex-1">
              <Search className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-ink/60" />
              <input
                value={q}
                onChange={(e) => setQ(e.target.value)}
                placeholder="Search booking number, customer, vendor or service"
                aria-label="Search bookings"
                className="h-11 w-full rounded-lg border-2 border-line pl-9 pr-3 text-[14px] text-ink outline-none placeholder:text-ink/50 focus:border-primary"
              />
            </div>
            <div className="md:w-[200px]">
              <Dropdown value={area} onChange={setArea} options={[{ value: "all", label: "All areas" }, ...areas]} aria-label="Area" />
            </div>
          </div>

          <ul className="divide-y divide-line">
            {rows.map((b) => (
              <li key={b.id}>
                <button
                  type="button"
                  onClick={() => {
                    setOpenId(b.id);
                    // On small screens the details sit under the list: bring them into view.
                    requestAnimationFrame(() => { if (window.innerWidth < 1280) document.getElementById("booking-detail")?.scrollIntoView({ behavior: "smooth", block: "start" }); });
                  }}
                  className={cn("flex w-full flex-wrap items-center gap-x-3 gap-y-1 px-4 py-3 text-left transition hover:bg-mint/50", openId === b.id && "bg-mint/60")}
                >
                  <span className="min-w-0 flex-1">
                    <span className="flex flex-wrap items-center gap-2">
                      <span className="text-[13px] font-bold text-ink/70">{b.id}</span>
                      <span className="font-bold text-ink">{b.service}</span>
                      {needsLook(b) && <AlertTriangle className="size-4 text-amber-600" aria-label="Needs a Look" />}
                    </span>
                    <span className="block text-[13px] text-ink/80">
                      {b.customer} → {b.vendor} · {b.area} · {whenLabel(b.when)}
                    </span>
                  </span>
                  <span className="text-[13px] font-semibold text-ink">{b.price ? formatPKR(b.price) : "—"}</span>
                  <StatusBadge status={b.status} />
                </button>
              </li>
            ))}
          </ul>
          {rows.length === 0 && <p className="p-8 text-center text-[14px] text-ink/80">No bookings match.</p>}
          <p className="border-t-2 border-line px-4 py-2.5 text-[13px] text-ink/80">Showing {rows.length} of {list.length} bookings</p>
        </section>

        {open ? <Detail key={open.id} b={open} update={update} /> : <div className={cn(portalCard, "h-fit p-6 text-center text-[14px] text-ink/80")}>Choose a booking to see it.</div>}
      </div>
    </div>
  );
}

function Detail({ b, update }: { b: AdminBooking; update: (next: AdminBooking) => void }) {
  const [cancelling, setCancelling] = useState(false);
  const [reason, setReason] = useState("");
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [busy, setBusy] = useState(false);
  const active = ["Requested", "Confirmed", "In progress"].includes(b.status);

  async function run(path: "cancel" | "remind", body: object, message: string) {
    setBusy(true);
    setError("");
    try {
      update(await api<AdminBooking>(`/admin/bookings/${b.number}/${path}`, { method: "POST", body }));
      setNotice(message);
      return true;
    } catch (e) {
      setError(errorText(e));
      return false;
    } finally {
      setBusy(false);
    }
  }

  async function cancel() {
    if (!reason) return setError("Choose a reason.");
    if (await run("cancel", { reason }, "Booking cancelled. Both sides got a notice.")) setCancelling(false);
  }

  return (
    <aside id="booking-detail" className={cn(portalCard, "h-fit scroll-mt-20 p-4 xl:sticky xl:top-20")}>
      <div className="flex items-start justify-between gap-2">
        <div>
          <p className="text-[13px] font-bold text-ink/70">Booking {b.id}</p>
          <h2 className="text-[18px] font-extrabold text-ink">{b.service}</h2>
          <p className="text-[13px] text-ink/80">{b.category}</p>
        </div>
        <StatusBadge status={b.status} />
      </div>

      {notice && (
        <p role="status" className="mt-3 flex items-center gap-1.5 text-[14px] font-semibold text-primary">
          <CircleCheck className="size-4" /> {notice}
        </p>
      )}

      {b.note && (
        <p className="mt-3 flex items-start gap-2 rounded-lg bg-warning-soft px-3 py-2 text-[13px] font-semibold text-amber-900">
          <AlertTriangle className="mt-0.5 size-4 shrink-0" /> {b.note}
        </p>
      )}

      <div className="mt-3 grid grid-cols-2 gap-2">
        <div className="rounded-xl border-2 border-line p-2.5">
          <p className="text-[12px] font-bold uppercase tracking-wide text-ink/60">Customer</p>
          <Link href={`/admin/customers/${b.customerId}`} className="font-bold text-primary hover:underline">{b.customer}</Link>
        </div>
        <div className="rounded-xl border-2 border-line p-2.5">
          <p className="text-[12px] font-bold uppercase tracking-wide text-ink/60">Vendor</p>
          <Link href={`/admin/vendors/${b.vendorId}`} className="font-bold text-primary hover:underline">{b.vendor}</Link>
        </div>
      </div>

      <ul className="mt-3 space-y-1.5 text-[14px] text-ink">
        <li className="flex items-center gap-2"><CalendarDays className="size-4 text-ink/60" /> {whenLabel(b.when)}</li>
        <li className="flex items-center gap-2"><MapPin className="size-4 text-ink/60" /> {b.area}</li>
        <li className="flex items-center gap-2">
          <Wallet className="size-4 text-ink/60" />
          {b.price ? `${formatPKR(b.price)} agreed` : "Price not agreed yet"}
          {b.status === "Completed" && (
            <span className={cn("ml-auto rounded-full px-2 py-0.5 text-[12px] font-bold", b.cash ? "bg-mint text-primary" : "bg-warning-soft text-amber-800")}>
              {b.cash ? "Cash recorded" : "Cash not recorded"}
            </span>
          )}
        </li>
      </ul>

      {b.complaint && (
        <Link href={`/admin/complaints?open=${b.complaint}`} className="mt-3 flex items-center gap-2 rounded-lg border-2 border-red-200 bg-red-50 px-3 py-2 text-[14px] font-bold text-red-700 hover:border-red-400">
          <Flag className="size-4" /> Open complaint {b.complaint}
        </Link>
      )}

      <div className="mt-4 border-t-2 border-line pt-3">
        <p className="text-[14px] font-bold text-ink">Activity</p>
        <ol className="mt-2 space-y-2 border-l-2 border-line pl-3">
          {b.events.map((e, i) => (
            <li key={i} className="text-[13px]">
              <span className="block text-ink">{e.text}</span>
              <span className="text-ink/60">{stampLabel(e.time)}</span>
            </li>
          ))}
        </ol>
      </div>

      {cancelling ? (
        <div className="mt-4 space-y-2 rounded-xl border-2 border-red-200 bg-red-50/60 p-3">
          <p className="text-[14px] font-bold text-ink">Cancel this booking?</p>
          <Dropdown value={reason} onChange={(v) => { setReason(v); setError(""); }} options={adminCancelReasons} placeholder="Choose a reason" aria-label="Reason" />
          {error && <p className="text-[13px] font-semibold text-red-700">{error}</p>}
          <div className="flex gap-2">
            <button type="button" onClick={() => { setCancelling(false); setError(""); }} className={cn(outlineBtn, "h-9 px-3")}>Keep It</button>
            <button type="button" disabled={busy} onClick={cancel} className="inline-flex h-9 items-center rounded-lg bg-red-600 px-3 text-[14px] font-bold text-white hover:bg-red-700">Yes, Cancel</button>
          </div>
        </div>
      ) : (
        <div className="mt-4 flex flex-wrap gap-2">
          {error && <p className="w-full text-[13px] font-semibold text-red-700">{error}</p>}
          {b.status === "Requested" && (
            <button
              type="button"
              disabled={busy}
              onClick={() => run("remind", { about: "reply" }, `${b.vendor} got a reminder.`)}
              className={cn(primaryBtn, "h-9 px-3")}
            >
              <BellRing className="size-4" /> Remind Vendor
            </button>
          )}
          {b.status === "Completed" && b.cash === false && (
            <button
              type="button"
              disabled={busy}
              onClick={() => run("remind", { about: "cash" }, `${b.vendor} was asked to record the cash.`)}
              className={cn(primaryBtn, "h-9 px-3")}
            >
              <Wallet className="size-4" /> Ask to Record Cash
            </button>
          )}
          {active && (
            <button type="button" onClick={() => setCancelling(true)} className={cn(outlineBtn, "h-9 px-3 hover:border-red-600 hover:text-red-700")}>
              <Ban className="size-4" /> Cancel Booking
            </button>
          )}
        </div>
      )}
      <p className="mt-3 text-[12px] text-ink/70">KaamSet does not hold money. Prices and cash are what the vendor recorded.</p>
    </aside>
  );
}
