"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useParams } from "next/navigation";
import { supabase } from "@/lib/supabase";
import { SITE } from "@/lib/site";
import AuthBar from "@/components/AuthBar";
import EnrollButton from "@/components/EnrollButton";

type ModuleRow = {
  id: string;
  title: string;
  description: string | null;
  position: number;
  total: number;
  done: number;
  locked: boolean;
};

type View =
  | { kind: "loading" }
  | { kind: "notfound" }
  | {
      kind: "ready";
      course: {
        id: string;
        title: string;
        description: string | null;
        price_rwf: number;
      };
      enrolled: boolean;
      removed: boolean;
      modules: ModuleRow[];
    };

export default function CoursePage() {
  const params = useParams<{ id: string }>();
  const id = params.id;
  const [view, setView] = useState<View>({ kind: "loading" });

  useEffect(() => {
    async function load() {
      const { data: course } = await supabase
        .from("courses")
        .select("id, title, description, price_rwf")
        .eq("id", id)
        .eq("is_published", true)
        .maybeSingle();
      if (!course) {
        setView({ kind: "notfound" });
        return;
      }

      const { data: mods } = await supabase
        .from("modules")
        .select("id, title, description, position")
        .eq("course_id", id)
        .eq("is_published", true)
        .order("position");
      const modules = mods ?? [];

      const { data: sess } = await supabase.auth.getSession();
      const user = sess.session?.user;

      let enrolled = false;
      let removed = false;
      if (user) {
        const { data: e } = await supabase
          .from("enrollments")
          .select("status")
          .eq("user_id", user.id)
          .eq("course_id", id)
          .maybeSingle();
        enrolled = e?.status === "active";
        removed = e?.status === "removed";
      }

      let rows: ModuleRow[] = modules.map((m) => ({
        id: m.id,
        title: m.title,
        description: m.description,
        position: m.position,
        total: 0,
        done: 0,
        locked: false,
      }));

      if (user && enrolled) {
        const isDemo = user.email === SITE.demoEmail;
        const { data: ls } = await supabase
          .from("lessons")
          .select("id, module_id")
          .eq("course_id", id)
          .eq("is_published", true);
        const { data: pr } = await supabase
          .from("lesson_progress")
          .select("lesson_id")
          .eq("user_id", user.id);
        const lessons = ls ?? [];
        const completed = new Set((pr ?? []).map((p) => p.lesson_id as string));

        const unlocked = new Map<string, boolean>();
        await Promise.all(
          modules.map(async (m) => {
            if (isDemo) {
              unlocked.set(m.id, true);
              return;
            }
            const { data: ok } = await supabase.rpc("is_module_unlocked", {
              p_module: m.id,
            });
            unlocked.set(m.id, ok === true);
          })
        );

        let previousLocked = false;
        rows = rows.map((m) => {
          const mine = lessons.filter((l) => l.module_id === m.id);
          const locked = previousLocked || !unlocked.get(m.id);
          previousLocked = locked;
          return {
            ...m,
            total: mine.length,
            done: mine.filter((l) => completed.has(l.id as string)).length,
            locked,
          };
        });
      }

      setView({ kind: "ready", course, enrolled, removed, modules: rows });
    }
    load();
  }, [id]);

  return (
    <main className="min-h-screen bg-amber-50 p-6 text-gray-900">
      <div className="mx-auto max-w-3xl">
        <AuthBar />
        <Link href="/" className="text-amber-700 underline">
          ← All courses
        </Link>

        {view.kind === "loading" && <p className="mt-6 text-gray-500">Loading...</p>}
        {view.kind === "notfound" && (
          <p className="mt-6 text-gray-600">Course not found.</p>
        )}

        {view.kind === "ready" && (
          <div>
            <h1 className="mt-4 text-3xl font-bold">{view.course.title}</h1>
            <p className="mt-2 text-gray-600">{view.course.description}</p>
            <p className="mt-3 font-semibold text-amber-700">
              {view.course.price_rwf === 0 ? "Free" : `${view.course.price_rwf} RWF`}
            </p>

            {!view.enrolled && (
              <div className="mt-4">
                <EnrollButton
                  courseId={view.course.id}
                  priceRwf={view.course.price_rwf}
                />
              </div>
            )}

            {view.removed && (
              <p className="mt-4 rounded bg-red-50 p-3 text-red-700">
                You were removed from this course after using all exam attempts.
                Please contact the instructor.
              </p>
            )}

            <h2 className="mt-8 text-xl font-semibold">Modules</h2>
            <div className="mt-3 space-y-3">
              {view.modules.length === 0 && (
                <p className="text-gray-500">Modules are coming soon.</p>
              )}
              {view.modules.map((m) => (
                <div
                  key={m.id}
                  className={
                    "flex flex-col gap-3 rounded-lg border p-4 sm:flex-row sm:items-center sm:justify-between " +
                    (view.enrolled && m.locked ? "bg-gray-50 text-gray-500" : "bg-white")
                  }
                >
                  <div>
                    <p className="font-semibold">
                      {m.position}. {m.title}
                    </p>
                    {m.description && (
                      <p className="text-sm text-gray-600">{m.description}</p>
                    )}
                    {view.enrolled && (
                      <p className="mt-1 text-sm">
                        {m.done} of {m.total} lessons complete
                      </p>
                    )}
                  </div>

                  {view.enrolled && !view.removed && (
                    <div className="shrink-0">
                      {m.locked ? (
                        <div className="text-sm">
                          🔒 Locked
                          <br />
                          <span className="text-gray-500">
                            Pass the previous module&apos;s exam
                          </span>
                        </div>
                      ) : (
                        <Link
                          href={`/courses/${view.course.id}/modules/${m.id}`}
                          className="inline-block rounded bg-green-600 px-5 py-3 text-center font-semibold text-white"
                        >
                          {m.total > 0 && m.done >= m.total
                            ? "Review"
                            : m.done > 0
                              ? "Continue"
                              : "Start learning"}
                        </Link>
                      )}
                    </div>
                  )}
                </div>
              ))}
            </div>

            {view.enrolled && (
              <Link
                href={`/courses/${view.course.id}/datasets`}
                className="mt-6 inline-block rounded border border-amber-600 px-4 py-2 font-semibold text-amber-700"
              >
                Datasets and files
              </Link>
            )}
          </div>
        )}
      </div>
    </main>
  );
}