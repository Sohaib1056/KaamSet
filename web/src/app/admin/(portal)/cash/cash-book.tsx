"use client";

import { useState } from "react";
import Link from "next/link";
import { AlertTriangle, BellRing, CircleCheck, Download, Plus, Search } from "lucide-react";
import { Dropdown } from "@/components/dropdown";
import { LoadState, outlineBtn, portalCard, primaryBtn } from "@/components/portal-ui";
import { api } from "@/lib/api";
import { useApi } from "@/lib/use-api";
import { dateLabel, downloadCsv, errorText, paymentMethods, type AdminVendor, type CashState, type JobCash, type PaymentMethod, type PlanPayment, type SiteSettings } from "@/lib/admin-api";
import { cn, formatPKR } from "@/lib/utils";

type Tab = "jobs" | "plans";

type Item = "Verified" | "Featured" | "Boost";

const stateStyle: Record<CashState, string> = {
  Recorded: "bg-mint text-primary",
  Missing: "bg-warning-soft text-amber-800",
  Disputed: "bg-red-50 text-red-700",
};

export function CashBook() {
  const jobs = useApi<JobCash[]>("/admin/cash");
  const payments = useApi<PlanPayment[]>("/admin/payments");
  const vendors = useApi<AdminVendor[]>("/admin/vendors");
  const settings = useApi<SiteSettings>("/admin/settings");
  const all = [jobs, payments, vendors, settings];
  if (!jobs.data || !payments.data || !vendors.data || !settings.data) {
    return <LoadState error={all.find((x) => x.error)?.error} onRetry={() => all.forEach((x) => x.reload())} />;
  }
  const p = settings.data.prices;
  return (
    <Book
      jobs={jobs.data}
      payments={payments.data}
      vendors={vendors.data}
      prices={{ Verified: p.verified, Featured: p.featured, Boost: p.boost }}
      onPaid={payments.reload}
    />
  );
}

function Book({
  jobs,
  payments,
  vendors,
  prices,
  onPaid,
}: {
  jobs: JobCash[];
  payments: PlanPayment[];
  vendors: AdminVendor[];
  prices: Record<Item, number>;
  onPaid: () => void;
}) {
  const [tab, setTab] = useState<Tab>("jobs");
  const [reminded, setReminded] = useState<number[]>([]);
  const [notice, setNotice] = useState("");

  const recorded = jobs.filter((j) => j.state === "Recorded").reduce((s, j) => s + (j.amount ?? 0), 0);
  const fees = payments.reduce((s, p) => s + p.amount, 0);

  const cards = [
    { label: "Job cash recorded", value: formatPKR(recorded), note: "Paid by customers to vendors" },
    { label: "Missing records", value: String(jobs.filter((j) => j.state === "Missing").length), note: "Done jobs with no cash", warn: true },
    { label: "Disputed", value: String(jobs.filter((j) => j.state === "Disputed").length), note: "Customer and vendor disagree", warn: true },
    { label: "Plan fees received", value: formatPKR(fees), note: "Paid to KaamSet", strong: true },
  ];

  return (
    <div className="space-y-4">
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        {cards.map((c) => (
          <div key={c.label} className={cn(portalCard, "p-3.5", c.strong && "border-primary/50 bg-mint/40")}>
            <p className="text-[13px] font-bold text-ink/75">{c.label}</p>
            <p className={cn("mt-0.5 text-[22px] font-extrabold", c.strong ? "text-primary" : c.warn && c.value !== "0" ? "text-amber-700" : "text-ink")}>{c.value}</p>
            <p className="text-[12px] text-ink/70">{c.note}</p>
          </div>
        ))}
      </div>

      <div className="flex flex-wrap gap-2" role="tablist">
        {(
          [
            ["jobs", "Job cash"],
            ["plans", "Plan and boost fees"],
          ] as const
        ).map(([id, label]) => (
          <button
            key={id}
            role="tab"
            aria-selected={tab === id}
            onClick={() => { setTab(id); setNotice(""); }}
            className={cn("h-9 rounded-full border-2 px-3.5 text-[14px] font-bold transition", tab === id ? "border-primary bg-primary text-white" : "border-line bg-white text-ink hover:border-primary/40")}
          >
            {label}
          </button>
        ))}
      </div>

      {notice && (
        <p role="status" className="flex items-center gap-1.5 text-[14px] font-semibold text-primary">
          <CircleCheck className="size-4" /> {notice}
        </p>
      )}

      {tab === "jobs" ? (
        <JobCashTable
          jobs={jobs.map((j) => (reminded.includes(j.job) ? { ...j, note: "Reminder sent just now. Waiting for the vendor." } : j))}
          onRemind={async (j) => {
            try {
              await api(`/admin/cash/${j.job}/remind`, { method: "POST" });
              setReminded((r) => [...r, j.job]);
              setNotice(`${j.vendor} got a reminder to note the cash for ${j.jobId}.`);
            } catch (e) {
              setNotice(errorText(e));
            }
          }}
        />
      ) : (
        <PlanPayments
          payments={payments}
          vendors={vendors}
          prices={prices}
          onAdd={(id) => {
            onPaid();
            setNotice(`Payment ${id} saved. Now switch on the plan in Plans and boosts.`);
          }}
        />
      )}
    </div>
  );
}

function JobCashTable({ jobs, onRemind }: { jobs: JobCash[]; onRemind: (j: JobCash) => void }) {
  const [q, setQ] = useState("");
  const [state, setState] = useState("all");
  const s = q.trim().toLowerCase();
  const rows = jobs.filter((j) => (state === "all" || j.state === state) && (!s || [j.jobId, j.vendor, j.customer, j.service].some((x) => x.toLowerCase().includes(s))));

  return (
    <section className={portalCard}>
      <div className="flex flex-col gap-2 border-b-2 border-line p-3 md:flex-row">
        <div className="relative flex-1">
          <Search className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-ink/60" />
          <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search job, vendor, customer or service" aria-label="Search job cash" className="h-11 w-full rounded-lg border-2 border-line pl-9 pr-3 text-[14px] text-ink outline-none placeholder:text-ink/50 focus:border-primary" />
        </div>
        <div className="md:w-[200px]">
          <Dropdown value={state} onChange={setState} options={[{ value: "all", label: "All records" }, "Recorded", "Missing", "Disputed"]} aria-label="Status" />
        </div>
        <button
          type="button"
          onClick={() => downloadCsv("kaamset-job-cash.csv", [["Date", "Job", "Vendor", "Customer", "Service", "Cash (PKR)", "Status"], ...rows.map((j) => [dateLabel(j.date), j.jobId, j.vendor, j.customer, j.service, j.amount ?? "", j.state])])}
          className={outlineBtn}
        >
          <Download className="size-4" /> CSV
        </button>
      </div>
      <div className="overflow-x-auto">
        <table className="w-full min-w-[860px] text-left text-[14px]">
          <thead>
            <tr className="text-[12px] uppercase tracking-wide text-ink/70">
              <th className="px-4 py-2.5 font-bold">Job</th>
              <th className="px-4 py-2.5 font-bold">Vendor</th>
              <th className="px-4 py-2.5 font-bold">Customer</th>
              <th className="px-4 py-2.5 font-bold">Service</th>
              <th className="px-4 py-2.5 text-right font-bold">Cash</th>
              <th className="px-4 py-2.5 font-bold">Status</th>
              <th className="px-4 py-2.5" />
            </tr>
          </thead>
          <tbody>
            {rows.map((j) => (
              <tr key={j.jobId} className="border-t border-line align-top hover:bg-mint/40">
                <td className="whitespace-nowrap px-4 py-3">
                  <Link href={`/admin/bookings?open=${j.job}`} className="font-bold text-primary hover:underline">{j.jobId}</Link>
                  <p className="text-[12px] text-ink/70">{dateLabel(j.date)}</p>
                </td>
                <td className="whitespace-nowrap px-4 py-3"><Link href={`/admin/vendors/${j.vendorId}`} className="font-semibold text-ink hover:text-primary">{j.vendor}</Link></td>
                <td className="whitespace-nowrap px-4 py-3 text-ink">{j.customer}</td>
                <td className="px-4 py-3 text-ink/85">
                  {j.service}
                  {j.note && (
                    <p className="mt-0.5 flex items-start gap-1 text-[12px] font-semibold text-amber-800">
                      <AlertTriangle className="mt-0.5 size-3.5 shrink-0" /> {j.note}
                    </p>
                  )}
                </td>
                <td className="whitespace-nowrap px-4 py-3 text-right font-bold text-ink">{j.amount ? formatPKR(j.amount) : "—"}</td>
                <td className="whitespace-nowrap px-4 py-3"><span className={cn("rounded-full px-2.5 py-0.5 text-[12px] font-bold", stateStyle[j.state])}>{j.state}</span></td>
                <td className="whitespace-nowrap px-4 py-3 text-right">
                  {j.state === "Missing" && (
                    <button type="button" onClick={() => onRemind(j)} className={cn(outlineBtn, "h-8 px-2.5 text-[13px]")}><BellRing className="size-3.5" /> Remind</button>
                  )}
                  {j.state === "Disputed" && j.complaint && (
                    <Link href={`/admin/complaints?open=${j.complaint}`} className={cn(outlineBtn, "h-8 px-2.5 text-[13px]")}>Open Complaint</Link>
                  )}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
        {rows.length === 0 && <p className="p-8 text-center text-[14px] text-ink/80">No records match.</p>}
      </div>
      <p className="border-t-2 border-line px-4 py-2.5 text-[13px] text-ink/80">Vendors record job cash when they mark a job done. KaamSet takes no share of it.</p>
    </section>
  );
}

function PlanPayments({
  payments,
  vendors,
  prices,
  onAdd,
}: {
  payments: PlanPayment[];
  vendors: AdminVendor[];
  prices: Record<Item, number>;
  onAdd: (receipt: string) => void;
}) {
  const [adding, setAdding] = useState(false);
  const [vendorId, setVendorId] = useState("");
  const [item, setItem] = useState<Item>("Verified");
  const [amount, setAmount] = useState(String(prices.Verified));
  const [method, setMethod] = useState<PaymentMethod | "">("");
  const [busy, setBusy] = useState(false);
  const [reference, setReference] = useState("");
  const [error, setError] = useState("");

  async function save() {
    const n = Number(amount);
    if (!vendorId) return setError("Choose the vendor.");
    if (!Number.isInteger(n) || n < 100) return setError("Enter the amount received, at least PKR 100.");
    if (!method) return setError("Choose how they paid.");
    if (method !== "cash_at_office" && reference.trim().length < 4) return setError("Enter the transaction ID from the receipt.");
    setBusy(true);
    try {
      const saved = await api<{ id: string }>("/admin/payments", {
        method: "POST",
        body: { vendorId, item: item.toLowerCase(), amount: n, method, ...(method !== "cash_at_office" && { transactionId: reference.trim() }) },
      });
      onAdd(saved.id);
    } catch (e) {
      return setError(errorText(e));
    } finally {
      setBusy(false);
    }
    setAdding(false);
    setVendorId("");
    setMethod("");
    setReference("");
    setError("");
  }

  return (
    <section className={portalCard}>
      <div className="flex flex-wrap items-center gap-2 border-b-2 border-line p-3">
        <p className="flex-1 text-[14px] text-ink/80">Fees vendors paid for plans and boosts. Save the payment first, then switch the plan on.</p>
        <button
          type="button"
          onClick={() => downloadCsv("kaamset-plan-fees.csv", [["Receipt", "Date", "Vendor", "For", "Amount (PKR)", "Method", "Reference", "Saved by"], ...payments.map((p) => [p.id, dateLabel(p.date), p.vendor, p.item, p.amount, p.method, p.reference ?? "", p.by])])}
          className={outlineBtn}
        >
          <Download className="size-4" /> CSV
        </button>
        {!adding && (
          <button type="button" onClick={() => setAdding(true)} className={primaryBtn}><Plus className="size-4" /> Add Payment</button>
        )}
      </div>

      {adding && (
        <div className="space-y-3 border-b-2 border-line bg-mint/30 p-3">
          <div className="grid gap-3 md:grid-cols-3">
            <div>
              <span className="mb-1 block text-[13px] font-bold text-ink">Vendor</span>
              <Dropdown value={vendorId} onChange={(v) => { setVendorId(v); setError(""); }} options={vendors.map((v) => ({ value: v.id, label: v.business === v.name ? v.name : `${v.name} (${v.business})` }))} placeholder="Choose vendor" aria-label="Vendor" />
            </div>
            <div>
              <span className="mb-1 block text-[13px] font-bold text-ink">Paid for</span>
              <Dropdown
                value={item}
                onChange={(v) => { const k = v as Item; setItem(k); setAmount(String(prices[k])); }}
                options={(["Verified", "Featured", "Boost"] as Item[]).map((k) => ({ value: k, label: `${k === "Boost" ? "Boost a service" : `${k} plan`} · PKR ${prices[k].toLocaleString()}` }))}
                aria-label="Paid for"
              />
            </div>
            <label className="block">
              <span className="mb-1 block text-[13px] font-bold text-ink">Amount received (PKR)</span>
              <input inputMode="numeric" value={amount} onChange={(e) => { setAmount(e.target.value.replace(/\D/g, "")); setError(""); }} className="h-11 w-full rounded-lg border-2 border-line bg-white px-3 text-[14px] text-ink outline-none focus:border-primary" />
            </label>
            <div>
              <span className="mb-1 block text-[13px] font-bold text-ink">Paid by</span>
              <Dropdown value={method} onChange={(v) => { setMethod(v as PaymentMethod); setError(""); }} options={paymentMethods} placeholder="Choose method" aria-label="Payment method" />
            </div>
            <label className="block md:col-span-2">
              <span className="mb-1 block text-[13px] font-bold text-ink">Transaction ID <span className="font-normal text-ink/70">(not needed for cash)</span></span>
              <input value={reference} onChange={(e) => { setReference(e.target.value); setError(""); }} placeholder="e.g. JC-88213" className="h-11 w-full rounded-lg border-2 border-line bg-white px-3 text-[14px] text-ink outline-none focus:border-primary" />
            </label>
          </div>
          {error && <p className="text-[13px] font-semibold text-red-700">{error}</p>}
          <div className="flex gap-2">
            <button type="button" onClick={() => { setAdding(false); setError(""); }} className={cn(outlineBtn, "h-9 px-3")}>Cancel</button>
            <button type="button" disabled={busy} onClick={save} className={cn(primaryBtn, "h-9 px-3 disabled:opacity-50")}>Save Payment</button>
          </div>
        </div>
      )}

      <div className="overflow-x-auto">
        <table className="w-full min-w-[820px] text-left text-[14px]">
          <thead>
            <tr className="text-[12px] uppercase tracking-wide text-ink/70">
              <th className="px-4 py-2.5 font-bold">Receipt</th>
              <th className="px-4 py-2.5 font-bold">Vendor</th>
              <th className="px-4 py-2.5 font-bold">For</th>
              <th className="px-4 py-2.5 font-bold">Method</th>
              <th className="px-4 py-2.5 font-bold">Saved by</th>
              <th className="px-4 py-2.5 text-right font-bold">Amount</th>
            </tr>
          </thead>
          <tbody>
            {payments.map((p) => (
              <tr key={p.id} className="whitespace-nowrap border-t border-line hover:bg-mint/40">
                <td className="px-4 py-3">
                  <span className="font-bold text-ink">{p.id}</span>
                  <p className="text-[12px] text-ink/70">{dateLabel(p.date)}</p>
                </td>
                <td className="px-4 py-3"><Link href={`/admin/vendors/${p.vendorId}`} className="font-semibold text-ink hover:text-primary">{p.vendor}</Link></td>
                <td className="px-4 py-3 text-ink">{p.item === "Boost" ? "Boost a service" : `${p.item} plan`}</td>
                <td className="px-4 py-3 text-ink">
                  {p.method}
                  {p.reference && <p className="text-[12px] text-ink/70">{p.reference}</p>}
                </td>
                <td className="px-4 py-3 text-ink/85">{p.by}</td>
                <td className="px-4 py-3 text-right font-bold text-ink">{formatPKR(p.amount)}</td>
              </tr>
            ))}
          </tbody>
          <tfoot>
            <tr className="border-t-2 border-ink/20">
              <td className="px-4 py-2.5 font-extrabold text-ink" colSpan={5}>Total</td>
              <td className="px-4 py-2.5 text-right font-extrabold text-primary">{formatPKR(payments.reduce((t, p) => t + p.amount, 0))}</td>
            </tr>
          </tfoot>
        </table>
      </div>
    </section>
  );
}
