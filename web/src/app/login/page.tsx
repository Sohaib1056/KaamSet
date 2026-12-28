import type { Metadata } from "next";
import { AuthForm } from "@/components/auth-form";
import { AuthShell } from "@/components/auth-shell";

export const metadata: Metadata = { title: "Sign In" };

export default function LoginPage() {
  return (
    <AuthShell title="Welcome back" subtitle="Sign in to book services, chat with professionals and track your jobs.">
      <AuthForm mode="login" />
    </AuthShell>
  );
}
