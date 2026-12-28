import { ButtonLink } from "@/components/ui";

export default function NotFound() {
  return (
    <div className="container-page flex flex-col items-center py-24 text-center">
      <p className="text-6xl font-extrabold text-brand">404</p>
      <h1 className="mt-4 text-3xl font-bold">This Page Isn&apos;t Here</h1>
      <p className="mt-2 text-muted">The link may be old, or the professional may no longer be listed.</p>
      <div className="mt-8 flex flex-wrap justify-center gap-3">
        <ButtonLink href="/">Go Home</ButtonLink>
        <ButtonLink href="/vendors" variant="outline">Find Professionals</ButtonLink>
      </div>
    </div>
  );
}
