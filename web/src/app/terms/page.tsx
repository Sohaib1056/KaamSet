import type { Metadata } from "next";
import { InfoPage } from "@/components/info-page";

export const metadata: Metadata = { title: "Terms of Use" };

export default function TermsPage() {
  return (
    <InfoPage
      title="Terms of use"
      subtitle="The simple rules for using KaamSet, for customers and professionals."
      updated="December 2026"
      note="Draft: this page must be reviewed by a legal advisor before launch."
      summary={[
        "KaamSet connects you with local professionals. The work is agreed between you and them.",
        "You need an account to book, chat or post your need.",
        "Customers pay professionals directly in cash. KaamSet takes no payments for jobs.",
        "Be honest and respectful, or your account may be closed.",
      ]}
      sections={[
        {
          title: "What KaamSet Does",
          text: "KaamSet helps customers find and contact local professionals. The price, timing and quality of the work are agreed between the customer and the professional.",
        },
        {
          title: "Your Account",
          text: "Anyone can browse KaamSet. To book, chat, post your need or offer services, you need an account.",
          points: [
            "Keep your account details correct and up to date.",
            "Do not share your login with anyone else.",
            "You are responsible for what happens on your account.",
          ],
        },
        {
          title: "For Customers",
          text: "Describe the work honestly, be available at the agreed time, and agree the price with the professional before work starts.",
        },
        {
          title: "For Professionals",
          text: "Registering is free. Verification, badges and extra visibility come with paid plans, which our team activates for you.",
          points: [
            "Use real photos and correct details.",
            "Agree the price before starting, and do not change it without the customer's approval.",
            "Follow the vendor guidelines.",
          ],
        },
        {
          title: "Payments",
          text: "Customers pay professionals directly in cash after the work. KaamSet does not collect payments for jobs and takes no commission.",
        },
        {
          title: "Reviews",
          text: "Reviews must be honest and based on a real job. We may remove reviews that are fake, abusive or break these rules.",
        },
        {
          title: "Closing Accounts",
          text: "We may pause or close accounts that break these terms or harm others. You can close your account at any time from the Contact page.",
        },
        {
          title: "Changes to These Terms",
          text: "We may update these terms. When we make important changes, we will tell you on the website.",
        },
      ]}
    />
  );
}
