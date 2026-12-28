"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { ChevronRight, Flag, Search } from "lucide-react";
import { Dropdown } from "@/components/dropdown";
import { LoadState, portalCard } from "@/components/portal-ui";
import { useApi } from "@/lib/use-api";
import { agoLabel, dateLabel, type AdminCustomer } from "@/lib/admin-api";
import { cn } from "@/lib/utils";

export function CustomerTable() {
  const { data, error, reload } = useApi<AdminCustomer[]>("/admin/customers");
  if (!data) return <LoadState error={error} onRetry={reload} />;
  return <Table customers={data} />;
}

function Table({ customers }: { customers: AdminCustomer[] }) {
  const [q, setQ] = useState("");
  const [state, setState] = useState("all");
  const [sort, setSort] = useState("newest");

  const rows = useMemo(() => {
    const s = q.trim().toLowerCase();
    const list = customers.filter(
      (c) => (state === "all" || c.state === state) && (!s || [c.name, c.phone, c.email, c.area].some((x) => x.toLowerCase().includes(s))),
    );
    if (sort === "bookings") return [...list].sort((a, b) => b.bookings - a.bookings);
    if (sort === "complaints") return [...list].sort((a, b) => b.complaints - a.complaints);
    return list;
  }, [customers, q, state, sort]);

  return (
    <section className={portalCard}>
      <div className="flex flex-col gap-2 border-b-2 border-line p-3 md:flex-row">
        <div className="relative flex-1">
          <Search className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-ink/60" />
          <input
            value={q}
            onChange={(e) => setQ(e.target.value)}
            placeholder="Search name, phone, email or area"
            aria-label="Search customers"
            className="h-11 w-full rounded-lg border-2 border-line pl-9 pr-3 text-[14px] text-ink outline-none placeholder:text-ink/50 focus:border-primary"
          />
        </div>
        <div className="grid grid-cols-2 gap-2 md:w-[380px]">
          <Dropdown value={state} onChange={setState} options={[{ value: "all", label: "All statuses" }, "Active", "Blocked"]} aria-label="Status" />
          <Dropdown
            value={sort}
            onChange={setSort}
            options={[
              { value: "newest", label: "Newest first" },
              { value: "bookings", label: "Most bookings" },
              { value: "complaints", label: "Most complaints" },
            ]}
            aria-label="Sort"
          />
        </div>
      </div>

      <div className="overflow-x-auto">
        <table className="w-full min-w-[820px] text-left text-[14px]">
          <thead>
            <tr className="text-[12px] uppercase tracking-wide text-ink/70">
              <th className="px-4 py-2.5 font-bold">Customer</th>
              <th className="px-4 py-2.5 font-bold">Area</th>
              <th className="px-4 py-2.5 font-bold">Bookings</th>
              <th className="px-4 py-2.5 font-bold">Posted needs</th>
              <th className="px-4 py-2.5 font-bold">Complaints</th>
              <th className="px-4 py-2.5 font-bold">Last active</th>
              <th className="px-4 py-2.5 font-bold">Status</th>
              <th className="px-4 py-2.5" />
            </tr>
          </thead>
          <tbody>
            {rows.map((c) => (
              <tr key={c.id} className="whitespace-nowrap border-t border-line transition hover:bg-mint/40">
                <td className="px-4 py-3">
                  <Link href={`/admin/customers/${c.id}`} className="font-bold text-ink hover:text-primary">{c.name}</Link>
                  <p className="text-[13px] text-ink/80">{c.phone || c.email} · joined {dateLabel(c.joined)}</p>
                </td>
                <td className="px-4 py-3 text-ink">{c.area}</td>
                <td className="px-4 py-3 font-semibold text-ink">{c.bookings}</td>
                <td className="px-4 py-3 text-ink">{c.jobPosts}</td>
                <td className="px-4 py-3">
                  {c.complaints ? (
                    <span className="inline-flex items-center gap-1 rounded-full bg-warning-soft px-2 py-0.5 text-[12px] font-bold text-amber-800">
                      <Flag className="size-3" /> {c.complaints}
                    </span>
                  ) : (
                    <span className="text-ink/60">0</span>
                  )}
                </td>
                <td className="px-4 py-3 text-ink/85">{c.lastActive ? agoLabel(c.lastActive) : "Not yet"}</td>
                <td className="px-4 py-3">
                  <span className={cn("rounded-full px-2.5 py-0.5 text-[12px] font-bold", c.state === "Active" ? "bg-mint text-primary" : "bg-red-50 text-red-700")}>{c.state}</span>
                </td>
                <td className="px-4 py-3 text-right">
                  <Link href={`/admin/customers/${c.id}`} aria-label={`Open ${c.name}`} className="inline-grid size-8 place-items-center rounded-lg text-ink/60 hover:bg-mint hover:text-primary">
                    <ChevronRight className="size-4" />
                  </Link>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
        {rows.length === 0 && <p className="p-8 text-center text-[14px] text-ink/80">No customers match.</p>}
      </div>
      <p className="border-t-2 border-line px-4 py-2.5 text-[13px] text-ink/80">
        Showing {rows.length} of {customers.length} customers
      </p>
    </section>
  );
}
