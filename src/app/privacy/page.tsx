import Link from "next/link";
import { SITE } from "@/lib/site";
import AuthBar from "@/components/AuthBar";
import Footer from "@/components/Footer";

export const metadata = { title: "Privacy | Muhirwa Data Academy" };

export default function PrivacyPage() {
  const supportEmail = String(
    (SITE as Record<string, unknown>).supportEmail ?? ""
  );
  const sections: { title: string; body: string[] }[] = [
    {
      title: "Who we are",
      body: [
        `${SITE.name} is an online learning platform run from Kigali, Rwanda, as a registered enterprise. This page explains in plain language what personal information we collect, why we collect it, and the choices you have.`,
      ],
    },
    {
      title: "What we collect",
      body: [
        "Account details: your full name and email address. Your password is stored in scrambled (hashed) form by our login provider, so we cannot read it.",
        "Profile details: your birth year, country, an optional city, and an optional profile photo.",
        "Learning activity: the courses you join, the lessons you complete, your exercise results, and your exam scores and attempts.",
        "Messages: what you write in the Help and feedback form, plus the optional name and email you give us and the page you were on.",
        "Technical information that our hosting providers record in the normal course of running a website, such as logs of requests.",
      ],
    },
    {
      title: "Why we use it",
      body: [
        "To create and run your account, show your progress, grade your exercises and exams, send you emails such as the confirmation and password reset links, and answer your messages.",
        "To understand, in summary form, who our learners are and how to improve the lessons and the platform.",
      ],
    },
    {
      title: "The AI tutor",
      body: [
        "When you ask the tutor a question, your question and the text of the lesson you are viewing are sent to Google's Gemini service to produce an answer. We do not keep the conversation in our own database.",
        "Because we use a free service tier, Google may use content sent to it to improve its products. Please do not type personal details, passwords or other private information into the tutor.",
      ],
    },
    {
      title: "Who can see your information",
      body: [
        "You can see your own information. The instructor and administrator of the platform can see learner profile details, progress, exam results and messages, in order to teach, support and improve the platform.",
        "We use these service providers to run the platform: Supabase (database, login and file storage, with data stored in the London region), Vercel (website hosting), Google (the AI tutor), and an email service to send account emails.",
        "We do not sell your information and we do not share it with advertisers.",
      ],
    },
    {
      title: "The guest preview",
      body: [
        "The guest preview is a sample account. Nothing you do in it is saved to a personal profile.",
      ],
    },
    {
      title: "How long we keep it",
      body: [
        "We keep your information while your account is open. You can ask us to delete your account and the information linked to it.",
      ],
    },
    {
      title: "Your choices",
      body: [
        "You can change your name, country, city and photo on the My profile page.",
        "You can ask us to show you what we hold about you, to correct it, or to delete it, by writing to us through Help and feedback.",
      ],
    },
    {
      title: "Security",
      body: [
        "We use access rules so that learners can only read their own progress and details, and exam answers are never sent to your browser. No system is perfectly secure, so please use a strong, unique password.",
      ],
    },
    {
      title: "Changes to this page",
      body: [
        "We may update this page as the platform grows. The date below shows when it last changed.",
      ],
    },
    {
      title: "Contact",
      body: [
        supportEmail
          ? `Write to us at ${supportEmail}, or use the Help and feedback form.`
          : "Use the Help and feedback form to reach us.",
      ],
    },
  ];

  return (
    <main className="min-h-screen bg-slate-50 px-6 pb-6 pt-4 text-gray-900">
      <div className="mx-auto max-w-3xl">
        <AuthBar />
        <Link href="/" className="text-blue-800 underline">
          ← Home
        </Link>
        <h1 className="mt-4 text-3xl font-bold">Privacy</h1>
        <p className="mt-2 text-sm text-gray-500">Last updated: December 2026</p>
        <div className="mt-6 space-y-6">
          {sections.map((s) => (
            <section key={s.title}>
              <h2 className="text-xl font-semibold">{s.title}</h2>
              <div className="mt-2 space-y-2 text-gray-700">
                {s.body.map((p, i) => (
                  <p key={i}>{p}</p>
                ))}
              </div>
            </section>
          ))}
        </div>
        <Footer />
      </div>
    </main>
  );
}