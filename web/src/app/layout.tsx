import type { Metadata, Viewport } from "next";
import { Suspense } from "react";
import { Plus_Jakarta_Sans } from "next/font/google";
import "./globals.css";
import { SiteHeader } from "@/components/site-header";
import { SiteFooter } from "@/components/site-footer";
import { BottomNav } from "@/components/bottom-nav";
import { PublicAppBar } from "@/components/public-app-bar";
import { ScrollTop } from "@/components/scroll-top";
import { PublicOnly } from "@/components/public-only";
import { InstallApp } from "@/components/install-app";
import { listCategories } from "@/lib/catalog";

const jakarta = Plus_Jakarta_Sans({
  variable: "--font-jakarta",
  subsets: ["latin"],
  weight: ["400", "500", "600", "700", "800"],
});

export const metadata: Metadata = {
  title: { default: "KaamSet: Trusted local professionals near you", template: "%s | KaamSet" },
  description: "Book verified plumbers, electricians, AC technicians and more in Gujranwala.",
  applicationName: "KaamSet",
  appleWebApp: { capable: true, title: "KaamSet", statusBarStyle: "default" },
};

export const viewport: Viewport = {
  themeColor: "#0e3b24",
};

export default async function RootLayout({ children }: LayoutProps<"/">) {
  const categories = await listCategories();
  return (
    <html lang="en" className={`${jakarta.variable} h-full`}>
      <body className="flex min-h-full flex-col">
        {/* PublicOnly reads the address; a page whose address is only known at request time (an id) renders it then. */}
        <Suspense fallback={null}>
          <PublicOnly>
            <SiteHeader categories={categories} />
            <PublicAppBar />
          </PublicOnly>
        </Suspense>
        <main className="flex-1">{children}</main>
        <Suspense fallback={null}>
          <PublicOnly>
            {/* Phones and the installed app work like an app: no footer (its links are on the Account tab). */}
            <div className="max-md:hidden standalone:hidden">
              <SiteFooter />
            </div>
            {/* Room under the page for the tab bar on phones */}
            <div className="h-[calc(84px+env(safe-area-inset-bottom))] md:hidden" aria-hidden />
            <BottomNav />
          </PublicOnly>
        </Suspense>
        <Suspense fallback={null}>
          <InstallApp />
          <ScrollTop />
        </Suspense>
      </body>
    </html>
  );
}
