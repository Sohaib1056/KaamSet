"use client";

import Link from "next/link";
import { CalendarCheck, CalendarX, FileText, Heart, Lock, MessageCircle, ShieldCheck, Wallet } from "lucide-react";
import type { Availability } from "@/lib/bookings";
import { useSaved } from "@/lib/saved";
import { cn } from "@/lib/utils";
import { buttonClass } from "@/components/ui";
import { signInTo, signUpTo, useSession } from "@/lib/session";
import { useApi } from "@/lib/use-api";

/**
 * Public profile: anyone can look, but contacting the professional happens
 * inside the customer portal, after sign up.
 */
export function ContactCard({ vendorId, vendorName, replyTime, serviceId }: { vendorId: string; vendorName: string; replyTime: string; serviceId?: string }) {
  const { session } = useSession();
  const saved = useSaved(session?.role === "customer");
  const availability = useApi<Availability>(`/vendors/${encodeURIComponent(vendorId)}/availability`).data;
  // Basic professionals take 3 booking requests a month; a quotation or a message still works.
  const closed = !!availability && (!availability.takingWork || availability.fullyBooked);
  const isSaved = saved.ids.includes(vendorId);
  const first = vendorName.split(" ")[0];
  const bookPath = `/dashboard/book/${vendorId}`;
  const chatPath = `/dashboard/messages?with=${vendorId}`;
  const quotePath = `/dashboard/quote/${vendorId}${serviceId ? `?service=${serviceId}` : ""}`;

  return (
    <div className="rounded-3xl border border-line bg-white p-5 shadow-xl shadow-ink/5 md:p-6">
      <h2 className="text-xl font-bold">Contact {first}</h2>
      <p className="mt-1 text-sm text-muted">Usually replies in {replyTime}.</p>

      {session ? (
        <div className="mt-5 grid gap-3">
          {closed ? (
            <p className="flex items-start gap-3 rounded-2xl border border-amber-200 bg-warning-soft p-4 text-sm text-ink">
              <CalendarX className="mt-0.5 size-5 shrink-0 text-amber-700" aria-hidden />
              <span>
                <span className="font-semibold">
                  {availability.takingWork ? `${first} is fully booked this month.` : `${first} is not taking new work right now.`}
                </span>{" "}
                You can still ask for a quotation or send a message.
              </span>
            </p>
          ) : (
            <Link href={bookPath} className={buttonClass({ size: "lg", className: "w-full" })}>
              <CalendarCheck className="size-5" /> Book a Visit
            </Link>
          )}
          <Link href={quotePath} className={buttonClass({ variant: "outline", size: "lg", className: "w-full" })}>
            <FileText className="size-5" /> Get Quotation
          </Link>
          <Link href={chatPath} className={buttonClass({ variant: "outline", size: "lg", className: "w-full" })}>
            <MessageCircle className="size-5" /> Message {first}
          </Link>
          {session.role === "customer" && (
            <button
              type="button"
              onClick={() => void saved.toggle(vendorId)}
              aria-pressed={isSaved}
              className={cn(
                "inline-flex h-11 items-center justify-center gap-2 rounded-xl text-[15px] font-semibold transition",
                isSaved ? "text-danger hover:bg-danger-soft" : "text-ink/80 hover:bg-mint hover:text-primary",
              )}
            >
              <Heart className={cn("size-5", isSaved && "fill-current")} /> {isSaved ? "Saved" : "Save for Later"}
            </button>
          )}
        </div>
      ) : (
        <>
          <div className="mt-5 flex items-start gap-3 rounded-2xl border border-primary/20 bg-mint p-4 text-sm">
            <Lock className="mt-0.5 size-5 shrink-0 text-primary" aria-hidden />
            <p>
              <span className="font-semibold text-ink">Sign up free to contact {first}.</span>{" "}
              <span className="text-muted">You can book a visit, ask for a quotation and chat from your KaamSet portal.</span>
            </p>
          </div>
          <div className="mt-4 grid gap-3">
            <Link href={signUpTo(bookPath)} className={buttonClass({ size: "lg", className: "w-full" })}>
              Sign Up to Contact {first}
            </Link>
            <Link href={signInTo(bookPath)} className={buttonClass({ variant: "outline", size: "lg", className: "w-full" })}>
              I Already Have an Account
            </Link>
          </div>
        </>
      )}

      <ul className="mt-5 space-y-3 border-t border-line pt-5 text-sm">
        <li className="flex items-start gap-3">
          <Wallet className="mt-0.5 size-5 shrink-0 text-primary" aria-hidden />
          <span>
            <span className="font-semibold">Pay in cash</span> <span className="text-muted">after the work is done.</span>
          </span>
        </li>
        <li className="flex items-start gap-3">
          <ShieldCheck className="mt-0.5 size-5 shrink-0 text-primary" aria-hidden />
          <span>
            <span className="font-semibold">Agree the price first.</span> <span className="text-muted">No work starts without your OK.</span>
          </span>
        </li>
      </ul>
    </div>
  );
}
