import { clsx, type ClassValue } from "clsx";
import { twMerge } from "tailwind-merge";

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

export function formatPKR(amount: number) {
  return `PKR ${amount.toLocaleString("en-PK")}`;
}

/** Photo URL: a path ("/images/x.jpg") or a full address (uploaded photos) is used as is; anything else is an Unsplash photo id. */
export function unsplash(id: string, width = 800) {
  if (id.startsWith("/") || /^https?:\/\//.test(id)) return id;
  return `https://images.unsplash.com/photo-${id}?auto=format&fit=crop&w=${width}&q=80`;
}

/** A link that opens directions to a map pin in the phone's map app (Google Maps or the browser). Safe on the server too. */
export const directionsUrl = (p: { lat: number; lng: number }) => `https://www.google.com/maps/dir/?api=1&destination=${p.lat},${p.lng}`;

/** "1 review", "3 reviews": the count with its word in the right form. */
export function plural(n: number, word: string) {
  return `${n} ${n === 1 ? word : `${word}s`}`;
}

/**
 * Brings the first field with an error into view. On a phone the error is
 * often above the button, so without this a failed send looks like nothing happened.
 */
export function showFirstError() {
  requestAnimationFrame(() => {
    const el = document.querySelector<HTMLElement>("[aria-invalid='true'], form .text-danger, form [role='alert']");
    el?.scrollIntoView({ behavior: "smooth", block: "center" });
  });
}
