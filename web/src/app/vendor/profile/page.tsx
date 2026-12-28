import type { Metadata } from "next";
import { ProfileForm } from "./profile-form";

/** Signed-in only: the sign-in check runs in the browser, so Next cannot prerender this page to validate it. */
export const instant = false;

export const metadata: Metadata = { title: "Profile" };

export default function VendorProfilePage() {
  return <ProfileForm />;
}
