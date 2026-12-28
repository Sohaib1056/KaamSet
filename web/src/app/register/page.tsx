import type { Metadata } from "next";
import { AuthForm } from "@/components/auth-form";
import { AuthShell } from "@/components/auth-shell";

export const metadata: Metadata = { title: "Create an Account" };

export default function RegisterPage() {
  return (
    <AuthShell title="Create your account" subtitle="Join free. Find trusted help, or start getting customers for your skills.">
      <AuthForm mode="register" />
    </AuthShell>
  );
}
