import type { Metadata } from "next";
import { PortfolioGrid } from "./portfolio-grid";

/** Signed-in only: the sign-in check runs in the browser, so Next cannot prerender this page to validate it. */
export const instant = false;

export const metadata: Metadata = { title: "Portfolio" };

export default function VendorPortfolioPage() {
  return <PortfolioGrid />;
}
