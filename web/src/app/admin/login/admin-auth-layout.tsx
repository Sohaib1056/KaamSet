import { History, KeyRound, ShieldCheck, UsersRound } from "lucide-react";
import { LogoMark } from "@/components/logo";

const points = [
  { icon: KeyRound, title: "Private sign in", text: "Email and password. Lost it? Reset it with a code sent to your email." },
  { icon: History, title: "Every action is recorded", text: "Approvals, hides and cancels are saved with your name." },
  { icon: UsersRound, title: "Team members only", text: "Only the owner can add or remove admin accounts." },
];

/** Split screen used by the admin sign in and reset pages. */
export function AdminAuthLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="flex min-h-screen flex-col bg-white lg:flex-row">
      {/* Brand side: full panel on large screens, a slim bar on phones */}
      <aside className="relative overflow-hidden bg-[#0a1f15] text-white lg:flex lg:w-[46%] lg:max-w-[620px] lg:flex-col lg:justify-between lg:p-12">
        <div className="pointer-events-none absolute -right-32 -top-32 size-[420px] rounded-full bg-brand/15 blur-3xl" />
        <div className="pointer-events-none absolute -bottom-40 -left-24 hidden size-[380px] rounded-full bg-primary/25 blur-3xl lg:block" />

        <div className="relative flex items-center gap-2 px-5 py-5 lg:p-0">
          <LogoMark className="h-8" />
          <span className="text-[20px] font-extrabold tracking-tight text-white">KaamSet</span>
          <span className="rounded-md bg-brand px-2 py-0.5 text-[11px] font-extrabold uppercase tracking-wide text-[#0a1f15]">Admin</span>
        </div>

        <div className="relative hidden lg:block">
          <span className="inline-flex items-center gap-1.5 rounded-full bg-white/10 px-3 py-1 text-[12px] font-bold uppercase tracking-wider text-brand">
            <ShieldCheck className="size-4" /> Restricted area
          </span>
          <h2 className="mt-4 text-[36px] font-extrabold leading-[1.1] tracking-tight">
            Keep KaamSet
            <br />
            safe and fair.
          </h2>
          <p className="mt-3 max-w-[420px] text-[16px] text-white/80">
            Check vendors, sort out complaints and keep cash records in one place.
          </p>

          <ul className="mt-8 space-y-4">
            {points.map(({ icon: Icon, title, text }) => (
              <li key={title} className="flex gap-3.5">
                <span className="grid size-10 shrink-0 place-items-center rounded-xl bg-white/10 text-brand ring-1 ring-white/10">
                  <Icon className="size-5" />
                </span>
                <span>
                  <span className="block text-[15px] font-bold">{title}</span>
                  <span className="block text-[14px] text-white/70">{text}</span>
                </span>
              </li>
            ))}
          </ul>
        </div>

        <p className="relative hidden text-[13px] text-white/55 lg:block">
          Not on the KaamSet team? This page is not for you. Go to kaamset.pk to find a professional.
        </p>
      </aside>

      <main className="flex flex-1 items-start justify-center px-5 py-8 sm:items-center sm:px-8 lg:py-12">
        <div className="w-full max-w-[420px]">{children}</div>
      </main>
    </div>
  );
}
