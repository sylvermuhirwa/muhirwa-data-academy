import Link from "next/link";
import { SITE } from "@/lib/site";
import AuthBar from "@/components/AuthBar";
import Footer from "@/components/Footer";

export const metadata = { title: "Terms | Muhirwa Data Academy" };

export default function TermsPage() {
  const supportEmail = String(
    (SITE as Record<string, unknown>).supportEmail ?? ""
  );
  const sections: { title: string; body: string[] }[] = [
    {
      title: "Using the platform",
      body: [
        `By creating an account on ${SITE.name} you agree to these terms. Please give accurate information, keep your password private, and use one account per person.`,
        "The guest preview is a shared sample account for looking around. It is not for learning beyond the lesson it opens.",
      ],
    },
    {
      title: "How learning works",
      body: [
        "Modules open in order. You unlock the next module by passing the final exam of the previous one.",
        "Exercises need 100% and can be repeated as often as you like. Final exams need 70% and allow 3 attempts. If you do not pass within 3 attempts you are removed from that course. You can ask us through Help and feedback to be reinstated, and we decide each case.",
      ],
    },
    {
      title: "Fair use",
      body: [
        "Please do not share exam questions or answers, try to bypass the locks, reach other people's information, send automated or excessive requests, or use the platform to harm others or break the law.",
        "We may suspend or close accounts that break these rules.",
      ],
    },
    {
      title: "Our content",
      body: [
        "The lessons, videos, slides, datasets, notebooks and questions belong to us or to our instructors. You may use them for your own learning. Please do not copy, republish or sell them.",
      ],
    },
    {
      title: "The AI tutor",
      body: [
        "The tutor is a learning aid. It can make mistakes and it is not professional advice. Please check important results, and do not type personal details into it.",
      ],
    },
    {
      title: "Free service and changes",
      body: [
        "The platform is free during our launch period. We may change, pause or remove features. If we introduce fees or certificates, we will tell you clearly first.",
      ],
    },
    {
      title: "Our responsibility",
      body: [
        "We work hard to keep the platform running and accurate, but we provide it as it is and cannot promise it will always be available or error-free. To the extent the law allows, we are not responsible for indirect losses that result from using it.",
      ],
    },
    {
      title: "Ending your account",
      body: [
        "You can stop using the platform at any time and ask us to delete your account. How we handle your information is explained on the Privacy page.",
      ],
    },
    {
      title: "Governing law and changes",
      body: [
        "These terms are governed by the laws of Rwanda. We may update them, and the date below shows when they last changed. If you keep using the platform after a change, you accept the new terms.",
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
        <h1 className="mt-4 text-3xl font-bold">Terms of use</h1>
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