"use client";

import { useState } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { CalendarX, CircleCheck, Loader2, MessageCircle, RotateCcw, Wallet } from "lucide-react";
import { Dropdown } from "@/components/dropdown";
import { PinMap, type Point } from "@/components/pin-map";
import { LoadState } from "@/components/portal-ui";
import { Button, buttonClass, Field, inputClass } from "@/components/ui";
import { api, ApiError } from "@/lib/api";
import { clockLabel, dayLabel, type Availability, type CustomerBooking } from "@/lib/bookings";
import type { Service } from "@/lib/data";
import { useApi } from "@/lib/use-api";
import { cn, showFirstError } from "@/lib/utils";

type Props = { vendorId: string; vendorName: string; services: Service[]; areas: string[]; city: string };

/** "Today", "Tomorrow" or "Sat" on the day buttons. */
function shortDay(d: { date: string; weekDay: string }) {
  const label = dayLabel(`${d.date}T12:00:00+05:00`);
  return label === "Today" ? label : label === "Tomorrow" ? label : d.weekDay;
}

/** Loads the professional's free visit times, and the old booking when booking again. */
export function BookingCard(props: Props) {
  const again = useSearchParams().get("again");
  const availability = useApi<Availability>(`/vendors/${encodeURIComponent(props.vendorId)}/availability`);
  const old = useApi<CustomerBooking>(again && /^\d+$/.test(again) ? `/bookings/${again}` : null);
  if (!availability.data || (again && old.loading)) return <LoadState error={availability.error} onRetry={availability.reload} />;
  const repeat = old.data?.vendor.id === props.vendorId ? old.data : undefined;
  return <Form {...props} availability={availability.data} repeat={repeat} />;
}

function Form({ vendorId, vendorName, services, areas, city, availability, repeat }: Props & { availability: Availability; repeat?: CustomerBooking }) {
  const first = vendorName.split(" ")[0];
  const days = availability.days;
  const [serviceId, setServiceId] = useState(services.find((s) => s.id === repeat?.service.id)?.id ?? services[0]?.id ?? "");
  const [date, setDate] = useState(days.find((d) => d.slots.some((s) => s.free))?.date ?? "");
  const [time, setTime] = useState("");
  const [area, setArea] = useState(repeat && areas.includes(repeat.area) ? repeat.area : "");
  const [address, setAddress] = useState(repeat?.address ?? "");
  const [details, setDetails] = useState(repeat?.details ?? "");
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [busy, setBusy] = useState(false);
  const [sent, setSent] = useState<CustomerBooking | null>(null);
  // The visit's pin: the one booked last time, else the home pin from My Profile, until the customer moves it.
  const home = useApi<{ location: Point | null }>("/customer/profile").data?.location ?? null;
  const [moved, setMoved] = useState<Point | null | undefined>(repeat?.location ?? undefined);
  const pin = moved === undefined ? home : moved;

  const day = days.find((d) => d.date === date);
  const service = services.find((s) => s.id === serviceId);
  const clear = (field: string) => setErrors((x) => ({ ...x, [field]: "", form: "" }));

  if (!availability.takingWork || availability.fullyBooked) {
    return (
      <div className="rounded-3xl border border-line bg-white p-6 text-center shadow-xl shadow-ink/5 max-lg:rounded-2xl max-lg:shadow-none">
        <CalendarX className="mx-auto size-14 text-amber-600" />
        <h2 className="mt-3 text-2xl font-bold">{availability.takingWork ? `${first} is fully booked this month` : `${first} is not taking new work right now`}</h2>
        <p className="mt-2 text-muted">You can ask for a quotation, send a message, or choose another professional.</p>
        <div className="mt-6 grid gap-3 sm:grid-cols-2">
          <Link href={`/dashboard/quote/${vendorId}`} className={buttonClass({ className: "w-full" })}>Get Quotation</Link>
          <Link href="/vendors" className={buttonClass({ variant: "outline", className: "w-full" })}>Find Another Professional</Link>
        </div>
      </div>
    );
  }

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    const next: Record<string, string> = {};
    if (!date) next.date = "Choose a day";
    if (!time) next.time = "Choose a time";
    if (!area) next.area = "Choose your area";
    if (address.trim().length < 5) next.address = "Enter your house and street";
    if (details.trim().length < 5) next.details = "Describe the work in a few words";
    setErrors(next);
    if (Object.keys(next).length) return showFirstError();

    setBusy(true);
    try {
      setSent(await api<CustomerBooking>("/bookings", { method: "POST", body: { vendor: vendorId, service: serviceId, date, time, area, address, location: pin, details } }));
    } catch (err) {
      if (err instanceof ApiError) setErrors({ ...err.fields, form: Object.keys(err.fields).length ? "" : err.message });
      else setErrors({ form: "Could not send the request. Please try again." });
    } finally {
      setBusy(false);
    }
  }

  if (sent) {
    return (
      <div className="rounded-3xl border border-line bg-white p-6 text-center shadow-xl shadow-ink/5 max-lg:rounded-2xl max-lg:shadow-none">
        <CircleCheck className="mx-auto size-14 text-brand" />
        <h2 className="mt-3 text-2xl font-bold">Request Sent</h2>
        <p className="mt-2 text-muted">
          {vendorName} will reply to your request for <b className="text-ink">{service?.title}</b>. We will let you know when they answer.</p>
        <p className="mx-auto mt-3 w-fit rounded-full bg-mint px-3 py-1 text-sm font-bold text-primary">
          {dayLabel(sent.visitStart)}, {clockLabel(time)}
        </p>
        <div className="mt-6 grid gap-3">
          <Link href={`/dashboard/bookings/${sent.id}`} className={buttonClass({ className: "w-full" })}>View Booking {sent.ref}</Link>
          <Link href={`/dashboard/messages?with=${vendorId}`} className={buttonClass({ variant: "outline", className: "w-full" })}>
            <MessageCircle className="size-5" /> Message {first}
          </Link>
        </div>
      </div>
    );
  }

  return (
    <form onSubmit={submit} noValidate className="min-w-0 space-y-5 rounded-3xl border border-line bg-white p-5 shadow-xl shadow-ink/5 max-lg:rounded-2xl max-lg:p-4 max-lg:shadow-none md:p-6">
      <div>
        <h2 className="text-xl font-bold max-lg:sr-only">Book a Visit</h2>
        <p className="text-sm text-muted max-lg:rounded-xl max-lg:bg-mint max-lg:px-3 max-lg:py-2.5 max-lg:text-[13px] max-lg:text-ink/75">Free to request. Each visit is {availability.visitHours === 1 ? "1 hour" : `${availability.visitHours} hours`}. Agree the price with the professional, then pay in cash after the work.</p>
      </div>

      {repeat && (
        <p className="flex items-start gap-2 rounded-xl border-2 border-primary/20 bg-mint px-3 py-2.5 text-[14px] text-ink">
          <RotateCcw className="mt-0.5 size-4 shrink-0 text-primary" />
          <span>Booking again from <span className="font-bold">{repeat.ref}</span>. We filled in the service, area and details. Pick a new day and time.</span>
        </p>
      )}

      <Field label="Service">
        <Dropdown value={serviceId} onChange={setServiceId} options={services.map((s) => ({ value: s.id, label: s.title }))} />
      </Field>

      <div>
        <span className="mb-1.5 block text-sm font-semibold">Day</span>
        {days.length ? (
          <div className="flex gap-1.5 overflow-x-auto pb-1">
            {days.map((d) => {
              const open = d.slots.some((s) => s.free);
              return (
                <button
                  key={d.date}
                  type="button"
                  disabled={!open}
                  onClick={() => { setDate(d.date); setTime(""); clear("date"); }}
                  className={cn(
                    "flex h-16 w-16 shrink-0 flex-col items-center justify-center rounded-xl border text-xs font-medium transition disabled:cursor-not-allowed disabled:opacity-40",
                    date === d.date ? "border-primary bg-primary text-white" : "border-line hover:border-primary",
                  )}
                >
                  {shortDay(d)}
                  <span className="text-base font-bold">{Number(d.date.slice(8))}</span>
                </button>
              );
            })}
          </div>
        ) : (
          <p className="text-sm text-muted">{first} has no working days set. Send a message to agree a time.</p>
        )}
        {errors.date && <span className="mt-1 block text-sm font-medium text-danger">{errors.date}</span>}
      </div>

      <div>
        <span className="mb-1.5 block text-sm font-semibold">Time</span>
        <div className="grid grid-cols-3 gap-2">
          {(day?.slots ?? []).map((s) => (
            <button
              key={s.time}
              type="button"
              disabled={!s.free}
              onClick={() => { setTime(s.time); clear("time"); }}
              className={cn(
                "h-12 rounded-xl border text-sm font-semibold transition disabled:cursor-not-allowed disabled:line-through disabled:opacity-40",
                time === s.time ? "border-primary bg-mint text-primary" : "border-line hover:border-primary",
              )}
            >
              {clockLabel(s.time)}
            </button>
          ))}
        </div>
        {!day && days.length > 0 && <p className="text-sm text-muted">Choose a day to see the free times.</p>}
        {errors.time && <span className="mt-1 block text-sm font-medium text-danger">{errors.time}</span>}
      </div>

      <Field label="Your area" error={errors.area}>
        <Dropdown
          value={area}
          onChange={(v) => { setArea(v); clear("area"); }}
          invalid={!!errors.area}
          placeholder="Select area"
          options={areas}
        />
      </Field>

      <Field label="House and street" error={errors.address}>
        <input
          value={address}
          onChange={(e) => { setAddress(e.target.value); clear("address"); }}
          maxLength={200}
          placeholder="House 21, Street 4"
          className={inputClass}
        />
      </Field>

      <div>
        <span className="mb-1.5 block text-sm font-semibold text-ink">Your home on the map <span className="font-normal text-muted">(optional)</span></span>
        <PinMap value={pin} focus={area ? `${area}, ${city}` : undefined} onChange={setMoved} />
        <p className="mt-1 text-[13px] text-muted">{first} sees the pin and the directions only after accepting.</p>
      </div>

      <Field label="What needs doing?" error={errors.details}>
        <textarea
          value={details}
          onChange={(e) => { setDetails(e.target.value); clear("details"); }}
          rows={3}
          maxLength={600}
          placeholder="AC is not cooling since yesterday."
          className={cn(inputClass, "h-auto py-3")}
        />
      </Field>

      <div className="flex items-start gap-3 rounded-2xl bg-mint p-4 text-sm">
        <Wallet className="mt-0.5 size-5 shrink-0 text-primary" />
        <p><span className="font-semibold">Pay directly in cash</span> to the professional after the work is done. {first} sees your address and phone only after accepting.</p>
      </div>

      {errors.form && <p role="alert" className="text-sm font-medium text-danger">{errors.form}</p>}

      <Button type="submit" size="lg" className="w-full" disabled={busy}>
        {busy && <Loader2 className="size-5 animate-spin" />} Send Booking Request
      </Button>
    </form>
  );
}
