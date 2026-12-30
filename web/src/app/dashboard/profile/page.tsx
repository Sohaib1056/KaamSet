import type { Metadata } from "next";
import { PageHeader } from "@/components/portal-ui";
import { ProfileForm } from "./profile-form";

/** Signed-in only: the sign-in check runs in the browser, so Next cannot prerender this page to validate it. */
export const instant = false;

export const metadata: Metadata = { title: "My Profile" };

export default function CustomerProfilePage() {
  return (
    <div className="mx-auto max-w-[1180px]">
      <div className="max-lg:hidden">
        <PageHeader title="My Profile" subtitle="Your details are shared with a professional only after you book them." />
      </div>
      <ProfileForm />
    </div>
  );
}
