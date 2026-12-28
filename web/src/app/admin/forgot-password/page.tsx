import type { Metadata } from "next";
import { Suspense } from "react";
import { ForgotForm } from "@/app/forgot-password/forgot-form";
import { AdminAuthLayout } from "../login/admin-auth-layout";

export const metadata: Metadata = { title: "Reset Admin Password", robots: { index: false, follow: false } };

/** Admin reset: email → code → new password. The only time an admin gets a code. */
export default function AdminForgotPasswordPage() {
  return (
    <AdminAuthLayout>
      <h1 className="text-[28px] font-extrabold leading-tight tracking-tight text-ink">Reset Your Password</h1>
      <p className="mb-7 mt-1.5 text-[15px] text-ink/75">
        We send a 6 digit code to the email on your admin account.
      </p>
      <Suspense>
        <ForgotForm signInHref="/admin/login" />
      </Suspense>
    </AdminAuthLayout>
  );
}
