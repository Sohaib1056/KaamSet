import type { Metadata } from "next";
import { Suspense } from "react";
import { AdminAuthLayout } from "./admin-auth-layout";
import { AdminLoginForm } from "./login-form";

export const metadata: Metadata = { title: "Admin Sign In", robots: { index: false, follow: false } };

export default function AdminLoginPage() {
  return (
    <AdminAuthLayout>
      <Suspense>
        <AdminLoginForm />
      </Suspense>
    </AdminAuthLayout>
  );
}
