import type { Metadata } from "next";
import { InfoPage } from "@/components/info-page";

export const metadata: Metadata = { title: "Privacy Policy" };

export default function PrivacyPage() {
  return (
    <InfoPage
      title="Privacy policy"
      subtitle="What information we collect, why we need it, and how we keep it safe."
      updated="December 2026"
      note="Draft: this page must be reviewed by a legal advisor before launch."
      summary={[
        "We only collect what we need to connect you with professionals.",
        "We never sell your information.",
        "Your exact address is shared only after a professional accepts your request.",
        "You can ask us to update or delete your account at any time.",
      ]}
      sections={[
        {
          title: "What We Collect",
          text: "When you use KaamSet we collect:",
          points: [
            "Your name, email, mobile number, city and area.",
            "Details of the jobs you book or post, and your messages with professionals.",
            "For professionals: business details, services, photos and the documents needed for checks.",
          ],
        },
        {
          title: "How We Use It",
          text: "We use your information to run KaamSet and keep it safe:",
          points: [
            "To connect customers with professionals.",
            "To send booking updates and important messages.",
            "To check professionals and prevent fraud.",
            "To improve our service.",
          ],
        },
        {
          title: "What Professionals See",
          text: "A professional sees your name, area and job details for requests you send them. Your exact address and phone number are shared only after they accept.",
        },
        {
          title: "How We Keep It Safe",
          text: "Only our team members who need your information can see it. We do not sell your information to anyone.",
        },
        {
          title: "How Long We Keep It",
          text: "We keep your information while your account is open. When you delete your account, we remove your personal details, except records we must keep by law.",
        },
        {
          title: "Your Choices",
          text: "You can update your details at any time, or ask us to delete your account from the Contact page.",
        },
      ]}
    />
  );
}
