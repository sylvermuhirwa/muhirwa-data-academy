"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { supabase } from "@/lib/supabase";
import AuthBar from "@/components/AuthBar";

type CourseCard = {
  id: string;
  title: string;
  description: string | null;
  total: number;
  done: number;
};

export default function MyLearningPage() {
  const [state, setState] = useState<"loading" | "guest" | "ready">("loading");
  const [cards, setCards] = useState<CourseCard[]>([]);

  useEffect(() => {
    async function load() {
      const { data } = await supabase.auth.getSession();
      const user = data.session?.user;
      if (!user) {
        setState("guest");
        return;
      }

      const { data: enrolled } = await supabase
        .from("enrollments")
        .select("course_id")
        .eq("user_id", user.id)
        .eq("status", "active");
      const ids = (enrolled ?? []).map((e) => e.course_id as string);

      if (ids.length === 0) {
        setCards([]);
        setState("ready");
        return;
      }

      const [coursesRes, lessonsRes, progressRes] = await Promise.all([
        supabase
          .from("courses")
          .select("id, title, description")
          .in("id", ids)
          .eq("is_published", true),
        supabase
          .from("lessons")
          .select("id, course_id")
          .in("course_id", ids)
          .eq("is_published", true),
        supabase
          .from("lesson_progress")
          .select("lesson_id")
          .eq("user_id", user.id),
      ]);

      const completed = new Set(
        (progressRes.data ?? []).map((p) => p.lesson_id as string)
      );
      const lessons = lessonsRes.data ?? [];

      setCards(
        (coursesRes.data ?? []).map((c) => {
          const own = lessons.filter((l) => l.course_id === c.id);
          return {
            id: c.id,
            title: c.title,
            description: c.description,
            total: own.length,
            done: own.filter((l) => completed.has(l.id as string)).length,
          };
        })
      );
      setState("ready");
    }
    load();
  }, []);

  return (
    <main className="min-h-screen bg-amber-50 p-6 text-gray-900">
      <div className="mx-auto max-w-3xl">
        <AuthBar />
        <Link href="/" className="text-amber-700 underline">
          ← Home
        </Link>
        <h1 className="mt-4 text-3xl font-bold">My Learning</h1>

        {state === "loading" && <p className="mt-6 text-gray-500">Loading...</p>}

        {state === "guest" && (
          <div className="mt-6 rounded-lg border bg-white p-5">
            <p>Please log in to see your courses and progress.</p>
            <Link
              href="/login"
              className="mt-4 inline-block rounded bg-amber-600 px-5 py-3 font-semibold text-white"
            >
              Log in / Sign up
            </Link>
          </div>
        )}

        {state === "ready" && cards.length === 0 && (
          <div className="mt-6 rounded-lg border bg-white p-5">
            <p className="text-gray-600">You have not joined any course yet.</p>
            <Link href="/#courses" className="mt-3 inline-block text-amber-700 underline">
              Browse courses
            </Link>
          </div>
        )}

        {state === "ready" && (
          <div className="mt-6 space-y-4">
            {cards.map((c) => {
              const percent = c.total > 0 ? Math.round((c.done / c.total) * 100) : 0;
              return (
                <div key={c.id} className="rounded-lg border bg-white p-5">
                  <h2 className="text-xl font-semibold">{c.title}</h2>
                  <p className="mt-1 text-gray-600">{c.description}</p>
                  <div className="mt-4 h-3 overflow-hidden rounded bg-gray-200">
                    <div
                      className="h-full bg-green-600"
                      style={{ width: `${percent}%` }}
                    />
                  </div>
                  <p className="mt-2 text-sm text-gray-600">
                    {c.done} of {c.total} lessons complete ({percent}%)
                  </p>
                  <Link
                    href={`/courses/${c.id}`}
                    className="mt-4 inline-block rounded bg-green-600 px-5 py-3 font-semibold text-white"
                  >
                    Open course
                  </Link>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </main>
  );
}