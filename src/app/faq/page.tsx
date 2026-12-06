import Link from "next/link";
import { SITE } from "@/lib/site";
import AuthBar from "@/components/AuthBar";
import Footer from "@/components/Footer";

export const metadata = { title: "FAQ | Muhirwa Data Academy" };

const FAQ: { q: string; a: string }[] = [
  {
    q: "What is this platform?",
    a: "It is an online academy that teaches practical data analytics (Excel, SQL, Power BI and later Python) using real African datasets and local examples, with an AI tutor on every lesson.",
  },
  {
    q: "Is it free?",
    a: "Learning is free during our launch period. If we introduce a small fee in the future, we will announce it clearly before anything changes.",
  },
  {
    q: "How do I join?",
    a: "Click Sign up, fill in the form and confirm your email using the link we send you. Then open a course and click Enroll.",
  },
  {
    q: "I did not receive the confirmation email.",
    a: "Check your spam folder and wait a few minutes. On the Log in page you can choose Resend confirmation email. If it still does not arrive, send us a message through Help and feedback.",
  },
  {
    q: "I forgot my password.",
    a: "On the Log in page click Forgot your password?, enter your email, and open the link we send you.",
  },
  {
    q: "Why is a module locked?",
    a: "Modules open in order. You unlock the next module by passing the final exam of the one before it.",
  },
  {
    q: "How do the exercises work?",
    a: "Most lessons have a short exercise. You need 100% to complete the lesson, and you can try as many times as you like. After each try you see which answers were right, with an explanation.",
  },
  {
    q: "How do the final exams work?",
    a: "Each module ends with a final exam. You need 70% to pass and you have 3 attempts. You see only your score and the attempts you have left. If you fail all 3 attempts you are removed from that course, and you can write to us through Help and feedback to ask to be reinstated.",
  },
  {
    q: "What is the AI tutor, and can I trust it?",
    a: "The tutor answers questions about the lesson you are on, using that lesson's material. It explains in plain language and gives hints before final answers to coding problems. Like any AI, it can make mistakes, so check important results and ask us if something looks wrong. Please never type personal details or passwords into it.",
  },
  {
    q: "What can I see as a guest?",
    a: "The guest preview lets you explore the first lesson of the first module so you can see how the platform works. To learn the rest, create a free account and enroll.",
  },
  {
    q: "Where are the datasets and notebooks?",
    a: "Each lesson has a Downloads section. All files for a course are also listed under Datasets and files on the course page.",
  },
  {
    q: "Will there be certificates?",
    a: "We plan to offer completion certificates later. They will show your name as it appears on your profile, so please check it on the My profile page.",
  },
  {
    q: "I found a problem or have an idea.",
    a: "Thank you. Please use Help and feedback. We read every message.",
  },
];

export default function FaqPage() {
  return (
    <main className="min-h-screen bg-slate-50 px-6 pb-6 pt-4 text-gray-900">
      <div className="mx-auto max-w-3xl">
        <AuthBar />
        <Link href="/" className="text-blue-800 underline">
          ← Home
        </Link>
        <h1 className="mt-4 text-3xl font-bold">Frequently asked questions</h1>
        <p className="mt-2 text-gray-600">
          Quick answers about {SITE.name}. Cannot find yours? Use{" "}
          <Link href="/contact" className="text-blue-800 underline">
            Help and feedback
          </Link>
          .
        </p>
        <div className="mt-6 space-y-3">
          {FAQ.map((f) => (
            <details key={f.q} className="rounded-lg border bg-white">
              <summary className="cursor-pointer px-4 py-3 font-semibold">{f.q}</summary>
              <p className="px-4 pb-4 text-gray-700">{f.a}</p>
            </details>
          ))}
        </div>
        <Footer />
      </div>
    </main>
  );
}