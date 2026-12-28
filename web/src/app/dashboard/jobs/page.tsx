import type { Metadata } from "next";
import Link from "next/link";
import { SquarePen } from "lucide-react";
import { PageHeader, primaryBtn } from "@/components/portal-ui";
import { JobPostList } from "./job-post-list";

/** Signed-in only: the sign-in check runs in the browser, so Next cannot prerender this page to validate it. */
export const instant = false;

export const metadata: Metadata = { title: "My Needs" };

export default function JobPostsPage() {
  return (
    <div className="mx-auto max-w-[1180px]">
      <PageHeader title="My Needs" subtitle="What you need, and the professionals who replied with their price. Compare them and choose one.">
        <Link href="/dashboard/post-job" className={primaryBtn}><SquarePen className="size-4" /> Post a New Need</Link>
      </PageHeader>

      <JobPostList />
    </div>
  );
}
