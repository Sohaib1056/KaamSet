// Fixed lists the vendor portal shows: plans, work places, verification levels and hours.

export type PlanName = "Basic" | "Verified" | "Featured";

/** Plans shown on the Become a vendor page and in the portal. Prices are tested in the market. */
export const vendorPlans: { name: PlanName; price: string; note: string; features: string[]; missing: string[]; highlight: boolean }[] = [
  {
    name: "Basic",
    price: "Free",
    note: "forever",
    features: ["Register your account", "Add your profile and 1 service", "Add your areas, hours and visit times", "3 booking requests a month", "Chat about your bookings and quotations"],
    missing: ["Only 1 service", "Not verified, no trust badges", "No photos or videos of past work", "No offers on customers' needs"],
    highlight: false,
  },
  {
    name: "Verified",
    price: "PKR 999",
    note: "per month",
    features: ["Everything in Basic", "Phone, CNIC, business and skill checks", "Trust badges on your profile", "Up to 10 services", "Photos and videos of past work", "Unlimited booking requests", "Send offers on customers' needs", "Any customer can message you"],
    missing: [],
    highlight: true,
  },
  {
    name: "Featured",
    price: "PKR 2,499",
    note: "per month",
    features: ["Everything in Verified", "Unlimited services", "Top of search results", "Featured on the home page", "Shown in customer suggestions", "AI tools for listings and offers"],
    missing: [],
    highlight: false,
  },
];

export type ServiceStatus = "Live" | "Under review" | "Changes needed" | "Paused";
export type WorkPlace = "home" | "shop" | "online";

export const workPlaces: { id: WorkPlace; label: string }[] = [
  { id: "home", label: "At customer's place" },
  { id: "shop", label: "At my shop" },
  { id: "online", label: "Online" },
];

/** What each verification level checks and asks for. Its state comes from GET /vendor/verification. */
export const verificationLevels = [
  {
    level: 1,
    title: "Mobile number and email",
    text: "We confirm your mobile number and email address.",
    docs: ["Your mobile number: our team calls you to confirm it", "Your email address"],
  },
  {
    level: 2,
    title: "Identity",
    text: "We check that you are who you say you are.",
    docs: ["CNIC front", "CNIC back", "A clear photo of your face"],
  },
  {
    level: 3,
    title: "Address or business",
    text: "We check where you live or where your shop is.",
    docs: ["Utility bill (electricity, gas or water)", "Shop photo or business card, if you have a shop"],
  },
  {
    level: 4,
    title: "Skills and experience",
    text: "We check your skills and past work.",
    docs: ["Certificate or diploma, if you have one", "Two customer references with phone numbers"],
  },
];

/** Help under each document's place on the Verification page. */
export const documentHints: Record<string, string> = {
  "CNIC front": "The side with your photo.",
  "CNIC back": "The side with your address.",
  "Photo of your face": "A clear selfie in good light, no sunglasses.",
  "Utility bill": "Electricity, gas or water bill with your address.",
  "Shop photo or business card": "If you have a shop: its front with the name board.",
  "Certificate or diploma": "If you have one: a course or trade certificate.",
  "Two customer references": "Name and phone number of two customers you worked for.",
};

export const planPerks: { label: string; plan: PlanName }[] = [
  { label: "Profile and 1 service", plan: "Basic" },
  { label: "Up to 10 services", plan: "Verified" },
  { label: "Unlimited services", plan: "Featured" },
  { label: "3 booking requests a month", plan: "Basic" },
  { label: "Verification and trust badges", plan: "Verified" },
  { label: "Unlimited booking requests and offers on needs", plan: "Verified" },
  { label: "Top of search and home page", plan: "Featured" },
  { label: "AI tools for listings", plan: "Featured" },
];

/** Business details, chosen on the vendor profile and shown on the public profile. */
export const teamSizes = [
  { id: "2-5", label: "2 to 5 people" },
  { id: "6-10", label: "6 to 10 people" },
  { id: "11-25", label: "11 to 25 people" },
  { id: "26+", label: "More than 25 people" },
] as const;
export type TeamSize = (typeof teamSizes)[number]["id"];

export const businessPlaces = [
  { id: "shop", label: "Shop" },
  { id: "workshop", label: "Workshop or factory" },
  { id: "office", label: "Office" },
  { id: "home", label: "Runs from home" },
] as const;
export type BusinessPlace = (typeof businessPlaces)[number]["id"];

export const registeredChoices = ["Yes, registered (NTN or SECP)", "Not registered"] as const;

export const weekDays = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"];

export const hours = [
  "6:00 AM", "7:00 AM", "8:00 AM", "9:00 AM", "10:00 AM", "11:00 AM", "12:00 PM",
  "1:00 PM", "2:00 PM", "3:00 PM", "4:00 PM", "5:00 PM", "6:00 PM", "7:00 PM",
  "8:00 PM", "9:00 PM", "10:00 PM",
];

