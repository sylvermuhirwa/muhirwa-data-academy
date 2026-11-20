import { Suspense } from "react";
import Link from "next/link";
import { supabase } from "@/lib/supabase";
import AuthBar from "@/components/AuthBar";
import Footer from "@/components/Footer";
import DemoButton from "@/components/DemoButton";
import EnrollButton from "@/components/EnrollButton";

const FEATURES = [
  {
    title: "Real African datasets",
    text: "Practise on examples from fintech, agriculture and health, not made-up numbers.",
  },
  {
    title: "AI Tutor",
    text: "Ask questions about each lesson and get guided help, in plain language.",
  },
  {
    title: "Auto-graded quizzes",
    text: "Check your understanding after every lesson and see explanations right away.",
  },
  {
    title: "Datasets and notebooks",
    text: "Download the files used in each lesson and follow along on your own computer.",
  },
];

async function CourseList() {
  const { data: courses, error } = await supabase
    .from("courses")
    .select("id, title, description, price_rwf")
    .eq("is_published", true);

  if (error) {
    return <p className="text-red-600">Could not load courses: {error.message}</p>;
  }

  if (!courses || courses.length === 0) {
    return <p className="text-gray-500">No courses yet.</p>;
  }

  const { data: modules } = await supabase
    .from("modules")
    .select("id, course_id, title, description, position")
    .eq("is_published", true)
    .order("position");

  return (
    <div className="mt-6 space-y-4">
      {courses.map((course) => {
        const own = (modules ?? []).filter((m) => m.course_id === course.id);
        return (
          <div key={course.id} className="rounded-lg border bg-white p-5">
            <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
              <div>
                <h3 className="text-xl font-semibold">{course.title}</h3>
                <p className="mt-1 text-gray-600">{course.description}</p>
                <p className="mt-3 font-semibold text-amber-700">
                  {course.price_rwf === 0 ? "Free" : `${course.price_rwf} RWF`}
                </p>
              </div>
              <div className="shrink-0">
                <EnrollButton courseId={course.id} priceRwf={course.price_rwf} />
              </div>
            </div>

            <details className="mt-4 rounded border bg-amber-50">
              <summary className="cursor-pointer px-4 py-3 font-semibold">
                What&apos;s inside ({own.length} {own.length === 1 ? "module" : "modules"})
              </summary>
              <div className="space-y-3 px-4 pb-4">
                {own.length === 0 && (
                  <p className="text-gray-500">Modules are coming soon.</p>
                )}
                {own.map((m) => (
                  <div key={m.id}>
                    <p className="font-semibold">
                      {m.position}. {m.title}
                    </p>
                    {m.description && (
                      <p className="text-sm text-gray-600">{m.description}</p>
                    )}
                  </div>
                ))}
              </div>
            </details>
          </div>
        );
      })}
    </div>
  );
}

export default function Home() {
  return (
    <main className="min-h-screen bg-amber-50 px-6 pb-6 pt-4 text-gray-900">
      <div className="mx-auto max-w-3xl">
        <AuthBar />

        <section className="py-10 text-center sm:py-16">
          <h1 className="text-3xl font-bold sm:text-5xl">
            Learn practical data analytics with real African datasets
          </h1>
          <p className="mx-auto mt-4 max-w-xl text-lg text-gray-600">
            Excel, SQL, Power BI and Python, taught with local examples and an AI
            tutor that guides you step by step.
          </p>
          <div className="mt-8 flex flex-wrap items-start justify-center gap-3">
            <DemoButton />
            <a
              href="#courses"
              className="rounded bg-amber-600 px-6 py-3 font-semibold text-white"
            >
              Browse courses
            </a>
            <Link
              href="/login"
              className="rounded border border-amber-600 px-6 py-3 font-semibold text-amber-700"
            >
              Log in / Sign up
            </Link>
          </div>
        </section>

        <section className="grid gap-4 sm:grid-cols-2">
          {FEATURES.map((f) => (
            <div key={f.title} className="rounded-lg border bg-white p-5">
              <h2 className="font-semibold">{f.title}</h2>
              <p className="mt-1 text-gray-600">{f.text}</p>
            </div>
          ))}
        </section>

        <section id="courses" className="pt-12">
          <h2 className="text-2xl font-semibold">Courses</h2>
          <Suspense
            fallback={<p className="mt-4 text-gray-500">Loading courses...</p>}
          >
            <CourseList />
          </Suspense>
        </section>

        <Footer />
      </div>
    </main>
  );
}