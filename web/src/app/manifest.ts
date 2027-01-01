import type { MetadataRoute } from "next";

/** Lets phones install KaamSet like an app: its name, icon and colours on the home screen. */
export default function manifest(): MetadataRoute.Manifest {
  return {
    id: "/",
    // Android shows the name, the icon and background_color on the screen that opens the app: the icon's own green
    // fills the whole screen, so the icon square disappears into it.
    name: "KaamSet",
    short_name: "KaamSet",
    description: "Book verified plumbers, electricians, AC technicians and more in Gujranwala.",
    // The app opens on its own start screen, or straight in the portal when signed in.
    start_url: "/app",
    scope: "/",
    display: "standalone",
    orientation: "portrait",
    background_color: "#0f3d24",
    theme_color: "#0e3b24",
    categories: ["business", "lifestyle", "utilities"],
    icons: [
      { src: "/icons/icon-192.png", sizes: "192x192", type: "image/png", purpose: "any" },
      { src: "/icons/icon-512.png", sizes: "512x512", type: "image/png", purpose: "any" },
      { src: "/icons/icon-maskable-512.png", sizes: "512x512", type: "image/png", purpose: "maskable" },
    ],
    shortcuts: [
      { name: "Find professionals", url: "/vendors", icons: [{ src: "/icons/icon-192.png", sizes: "192x192" }] },
      { name: "My bookings", url: "/dashboard/bookings", icons: [{ src: "/icons/icon-192.png", sizes: "192x192" }] },
      { name: "Vendor portal", url: "/vendor/dashboard", icons: [{ src: "/icons/icon-192.png", sizes: "192x192" }] },
    ],
  };
}
