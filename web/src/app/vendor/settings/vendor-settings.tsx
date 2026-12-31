"use client";

import { useState } from "react";
import Link from "next/link";
import {
  Bell,
  CalendarOff,
  CircleCheck,
  Lock,
  LogOut,
  Mail,
  ShieldCheck,
} from "lucide-react";
import { AccountSecurity } from "@/components/account-security";
import { Dropdown } from "@/components/dropdown";
import { PhoneField } from "@/components/phone-field";
import {
  CardTitle,
  LoadState,
  outlineBtn,
  portalCard,
  primaryBtn,
} from "@/components/portal-ui";
import { SettingRow, Toggle } from "@/components/settings-ui";
import { api, ApiError } from "@/lib/api";
import { useApi } from "@/lib/use-api";
import { signOutTo, useSession } from "@/lib/session";
import { cn } from "@/lib/utils";

const alertList = [
  {
    key: "requests",
    title: "New booking requests",
    text: "Reply fast. Customers often book the first one who replies.",
  },
  {
    key: "messages",
    title: "New messages",
    text: "When a customer writes to you.",
  },
  {
    key: "jobs",
    title: "Customer needs near you",
    text: "When a customer in your areas posts what they need.",
  },
  {
    key: "reviews",
    title: "New reviews",
    text: "When a customer reviews your work.",
  },
] as const;

const backOptions = {
  Tomorrow: "tomorrow",
  "In 3 days": "3days",
  "In a week": "week",
  "I will turn it on myself": "manual",
} as const;
/** Shown while a date is already set: saving keeps that date. */
const KEEP = "On the date already set";
type BackLabel = keyof typeof backOptions | typeof KEEP;
const backValue = (l: BackLabel) => (l === KEEP ? "keep" : backOptions[l]);

type Alerts = {
  requests: boolean;
  messages: boolean;
  jobs: boolean;
  reviews: boolean;
};
type Settings = {
  takingWork: boolean;
  backToWorkAt: string | null;
  alerts: Alerts;
};

export function VendorSettings() {
  const { data, error, reload } = useApi<Settings>("/vendor/settings");
  if (!data) return <LoadState error={error} onRetry={reload} />;
  return <SettingsForm initial={data} />;
}

function SettingsForm({ initial }: { initial: Settings }) {
  const { session } = useSession();
  const [taking, setTaking] = useState(initial.takingWork);
  const [backOn, setBackOn] = useState<BackLabel>(
    initial.backToWorkAt ? KEEP : "I will turn it on myself",
  );
  const [backAt, setBackAt] = useState(initial.backToWorkAt);
  const [alerts, setAlerts] = useState<Alerts>(initial.alerts);
  const [saved, setSaved] = useState(false);
  const [saving, setSaving] = useState(false);
  const [problem, setProblem] = useState("");

  async function save() {
    setSaving(true);
    setProblem("");
    try {
      const next = await api<Settings>("/vendor/settings", {
        method: "PUT",
        body: { takingWork: taking, backOn: backValue(backOn), alerts },
      });
      setBackAt(next.backToWorkAt);
      setBackOn(next.backToWorkAt ? KEEP : "I will turn it on myself");
      setSaved(true);
    } catch (err) {
      setProblem(
        err instanceof ApiError
          ? err.message
          : "Could not save. Check your internet and try again.",
      );
    } finally {
      setSaving(false);
    }
  }

  const change =
    <T,>(set: (v: T) => void) =>
    (v: T) => {
      set(v);
      setSaved(false);
    };

  return (
    <div className="space-y-4">
      <div className="grid items-start gap-4 lg:grid-cols-2">
        {/* Availability */}
        <section className={cn(portalCard, "p-4 md:p-5")}>
          <CardTitle
            icon={CalendarOff}
            title="Taking New Work"
            subtitle="Turn this off when you are on leave or fully booked."
          />
          <ul className="mt-2">
            <SettingRow
              title={
                taking
                  ? "You are taking new bookings"
                  : "New bookings are paused"
              }
              text={
                taking
                  ? "Customers see you as available."
                  : "Your profile shows “Busy” and customers cannot send requests."
              }
            >
              <Toggle
                on={taking}
                onChange={change(setTaking)}
                label="Taking new work"
              />
            </SettingRow>
          </ul>
          {!taking && (
            <div className="mt-1 max-w-xs">
              <span className="mb-1 block text-[13px] font-bold text-ink">
                Turn back on
              </span>
              <Dropdown
                value={backOn}
                onChange={change((v: string) => setBackOn(v as BackLabel))}
                options={
                  [
                    ...(backAt ? [KEEP] : []),
                    ...Object.keys(backOptions),
                  ] as BackLabel[]
                }
                aria-label="Turn back on"
              />
              <p className="mt-1 text-[12px] text-ink/70">
                {backAt &&
                  `Turns back on by itself on ${new Date(backAt).toLocaleString("en-PK", { weekday: "short", day: "numeric", month: "short", hour: "numeric", minute: "2-digit" })}. `}
                Bookings you already accepted stay as they are.
              </p>
            </div>
          )}
        </section>

        {/* Alerts */}
        <section className={cn(portalCard, "p-4 md:p-5")}>
          <CardTitle icon={Bell} title="Email Alerts" />
          <ul className="mt-1 divide-y-2 divide-line">
            {alertList.map((a) => (
              <SettingRow key={a.key} title={a.title} text={a.text}>
                <Toggle
                  on={alerts[a.key]}
                  onChange={change((v: boolean) =>
                    setAlerts((x) => ({ ...x, [a.key]: v })),
                  )}
                  label={a.title}
                />
              </SettingRow>
            ))}
          </ul>
          <p className="mt-2 text-[12px] text-ink/70">
            Alerts come to {session?.email || "your email"}. The bell in your
            portal always shows them.
          </p>
        </section>
      </div>

      {/* Account */}
      <section className={cn(portalCard, "p-4 md:p-5")}>
        <CardTitle icon={ShieldCheck} title="Account and Sign In" />
        <div className="mt-4 grid gap-4 sm:grid-cols-2">
          <div className="min-w-0">
            <span className="mb-1 block text-[14px] font-bold text-ink">
              Email
            </span>
            <div className="flex h-10 items-center gap-2 rounded-lg border-2 border-line bg-gray-50 px-3 text-[14px] text-ink">
              <Mail className="size-4 shrink-0 text-ink/60" />{" "}
              <span className="truncate">{session?.email || "Not added"}</span>
              <Lock className="ml-auto size-4 shrink-0 text-ink/50" />
            </div>
            <span className="mt-1 block text-[12px] text-ink/70">
              You sign in with this email. Password reset codes come here.
            </span>
          </div>
          <PhoneField
            phone={session?.phone ?? null}
            hint="Customers see it only after you accept a booking."
          />
        </div>
        <AccountSecurity />
      </section>

      <section
        className={cn(
          portalCard,
          "flex flex-col gap-3 p-4 sm:flex-row sm:items-center md:p-5",
        )}
      >
        <p className="flex-1 text-[14px] text-ink/80">
          Want to close your vendor account?{" "}
          <Link
            href="/contact"
            className="font-bold text-primary hover:underline"
          >
            Contact support
          </Link>
          . Your reviews and past jobs are kept for customers&apos; records.
        </p>
        <button
          type="button"
          onClick={() => signOutTo("/")}
          className={cn(outlineBtn, "hover:border-red-600 hover:text-red-700")}
        >
          <LogOut className="size-4" /> Sign Out
        </button>
      </section>

      <div className="sticky bottom-20 max-lg:bottom-[calc(72px+env(safe-area-inset-bottom))] z-20 flex items-center justify-end gap-3 rounded-2xl border-2 border-primary/20 bg-white/95 p-3 backdrop-blur lg:bottom-4">
        {problem && (
          <span
            role="alert"
            className="mr-auto text-[14px] font-semibold text-red-700"
          >
            {problem}
          </span>
        )}
        {saved && (
          <span
            role="status"
            className="mr-auto inline-flex items-center gap-1.5 text-[14px] font-semibold text-primary"
          >
            <CircleCheck className="size-5" /> Settings saved
          </span>
        )}
        <button
          type="button"
          onClick={save}
          disabled={saving}
          className={primaryBtn}
        >
          {saving ? "Saving…" : "Save Settings"}
        </button>
      </div>
    </div>
  );
}
