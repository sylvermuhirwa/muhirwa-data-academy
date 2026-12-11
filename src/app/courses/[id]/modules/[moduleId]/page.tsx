"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useParams } from "next/navigation";
import { supabase } from "@/lib/supabase";
import { SITE } from "@/lib/site";
import AuthBar from "@/components/AuthBar";

const TYPE_LABELS: Record<string, string> = {
  video: "Video",
  slides: "Slides",
  reading: "Reading",
  exercise: "Exercise",
  quiz: "Quiz",
  exam: "Final exam",
};

type LessonRow = {
  id: string;
  title: string;
  item_type: string;
  week: number;
  done: boolean;
};

type Page =
  | { kind: "loading" }
  | { kind: "guest" }
  | { kind: "notfound" }
  | { kind: "not_enrolled" }
  | { kind: "locked"; title: string; isDemo: boolean }
  | {
      kind: "ready";
      title: string;
      description: string | null;
      position: number;
      lessons: LessonRow[];
      isDemo: boolean;
      openId: string | null;
      enrolledAt: string | null;
    };

function opensDate(enrolledAt: string | null, week: number): Date | null {
  if (!enrolledAt || week <= 1) return null;
  const d = new Date(enrolledAt);
  d.setDate(d.getDate() + (week - 1) * 7);
  return d.getTime() > Date.now() ? d : null;
}

export default function ModulePage() {
  const params = useParams<{ id: string; moduleId: string }>();
  const id = params.id;
  const moduleId = params.moduleId;
  const [page, setPage] = useState<Page>({ kind: "loading" });

  useEffect(() => {
    async function load() {
      const { data } = await supabase.auth.getSession();
      const user = data.session?.user;
      if (!user) {
        setPage({ kind: "guest" });
        return;
      }
      const isDemo = user.email === SITE.demoEmail;

      const { data: mod } = await supabase
        .from("modules")
        .select("id, title, description, position")
        .eq("id", moduleId)
        .eq("course_id", id)
        .eq("is_published", true)
        .maybeSingle();
      if (!mod) {
        setPage({ kind: "notfound" });
        return;
      }

      let enrolledAt: string | null = null;
      if (isDemo) {
        const { data: first } = await supabase
          .from("modules")
          .select("id")
          .eq("course_id", id)
          .eq("is_published", true)
          .order("position")
          .limit(1);
        if (!first || first[0]?.id !== moduleId) {
          setPage({ kind: "locked", title: mod.title, isDemo: true });
          return;
        }
      } else {
        const { data: enrollment } = await supabase
          .from("enrollments")
          .select("status, created_at, schedule_start")
          .eq("user_id", user.id)
          .eq("course_id", id)
          .maybeSingle();
        if (!enrollment || enrollment.status !== "active") {
          setPage({ kind: "not_enrolled" });
          return;
        }
        enrolledAt = (enrollment.schedule_start ?? enrollment.created_at) as string;

        const { data: courseModules } = await supabase
          .from("modules")
          .select("id, position")
          .eq("course_id", id)
          .eq("is_published", true)
          .lte("position", mod.position)
          .order("position");
        const checks = await Promise.all(
          (courseModules ?? []).map(async (m) => {
            const { data: ok } = await supabase.rpc("is_module_unlocked", {
              p_module: m.id,
            });
            return ok === true;
          })
        );
        if (checks.some((ok) => !ok)) {
          setPage({ kind: "locked", title: mod.title, isDemo: false });
          return;
        }
      }

      const { data: lessonData } = await supabase
        .from("lessons")
        .select("id, title, item_type, position, release_week")
        .eq("module_id", moduleId)
        .eq("is_published", true)
        .order("position");
      const raw = lessonData ?? [];
      const openId =
        (raw.find((l) => l.item_type !== "exam")?.id as string | undefined) ?? null;

      const { data: progress } = await supabase
        .from("lesson_progress")
        .select("lesson_id")
        .eq("user_id", user.id)
        .in(
          "lesson_id",
          raw.map((l) => l.id as string)
        );
      const done = new Set((progress ?? []).map((p) => p.lesson_id as string));

      const lessons: LessonRow[] = [
        ...raw.filter((l) => l.item_type !== "exam"),
        ...raw.filter((l) => l.item_type === "exam"),
      ].map((l) => ({
        id: l.id,
        title: l.title,
        item_type: l.item_type,
        week: (l.release_week as number | null) ?? 1,
        done: done.has(l.id),
      }));

      setPage({
        kind: "ready",
        title: mod.title,
        description: mod.description,
        position: mod.position,
        lessons,
        isDemo,
        openId,
        enrolledAt,
      });
    }
    load();
  }, [id, moduleId]);

  return (
    <main className="min-h-screen bg-slate-50 p-6 text-gray-900">
      <div className="mx-auto max-w-3xl">
        <AuthBar />
        <Link href={`/courses/${id}`} className="text-blue-800 underline">
          ← Back to course
        </Link>
        <h1 className="mt-4 text-3xl font-bold">My Learning</h1>

        {page.kind === "loading" && <p className="mt-6 text-gray-500">Loading...</p>}

        {page.kind === "guest" && (
          <div className="mt-6 rounded-lg border bg-white p-5">
            <p>Please log in to open this module.</p>
            <Link
              href={`/login?next=/courses/${id}`}
              className="mt-4 inline-block rounded bg-blue-800 px-5 py-3 font-semibold text-white"
            >
              Log in
            </Link>
          </div>
        )}

        {page.kind === "notfound" && (
          <p className="mt-6 text-gray-600">Module not found.</p>
        )}

        {page.kind === "not_enrolled" && (
          <p className="mt-6 text-gray-600">
            You need to enroll in this course first.{" "}
            <Link href={`/courses/${id}`} className="text-blue-800 underline">
              Go to the course
            </Link>
          </p>
        )}

        {page.kind === "locked" && (
          <div className="mt-6 rounded-lg border bg-white p-5">
            <h2 className="text-2xl font-bold">🔒 {page.title}</h2>
            {page.isDemo ? (
              <>
                <p className="mt-2 text-gray-600">
                  The guest preview includes only module 1. Create a free
                  account to unlock everything.
                </p>
                <Link
                  href="/signup"
                  className="mt-4 inline-block rounded bg-blue-800 px-5 py-3 font-semibold text-white"
                >
                  Create a free account
                </Link>
              </>
            ) : (
              <p className="mt-2 text-gray-600">
                This module is locked. Pass the previous module&apos;s final
                exam to open it.
              </p>
            )}
          </div>
        )}

        {page.kind === "ready" && (
          <div>
            <h2 className="mt-4 text-2xl font-semibold">
              {page.position}. {page.title}
            </h2>
            {page.description && (
              <p className="mt-2 text-gray-600">{page.description}</p>
            )}

            <div className="mt-6 space-y-3">
              {page.lessons.length === 0 && (
                <p className="text-gray-500">Lessons are coming soon.</p>
              )}
              {page.lessons.map((l, index) => {
                const isExam = l.item_type === "exam";
                const others = page.lessons.filter((x) => x.item_type !== "exam");
                const examReady = !page.isDemo && others.every((x) => x.done);
                const demoLocked = page.isDemo && l.id !== page.openId;
                const opens = page.isDemo ? null : opensDate(page.enrolledAt, l.week);
                const label = isExam ? "Final exam" : `${page.position}.${index + 1}`;
                const row = (
                  <div className="flex items-center justify-between gap-3">
                    <div>
                      <span className="mr-2 text-sm text-gray-500">{label}</span>
                      <span className="font-semibold">{l.title}</span>
                      <span className="ml-3 rounded bg-gray-100 px-2 py-1 text-xs text-gray-700">
                        {TYPE_LABELS[l.item_type] ?? l.item_type}
                      </span>
                      {!isExam && l.week > 1 && !page.isDemo && (
                        <span className="ml-2 rounded bg-blue-50 px-2 py-1 text-xs text-blue-900">
                          Week {l.week}
                        </span>
                      )}
                    </div>
                    {l.done && !page.isDemo && (
                      <span className="text-green-700">✓ Done</span>
                    )}
                  </div>
                );
                if (demoLocked) {
                  return (
                    <div
                      key={l.id}
                      className="rounded-lg border bg-gray-50 p-4 text-gray-500"
                    >
                      {row}
                      <p className="mt-1 text-sm">🔒 Create an account to unlock.</p>
                    </div>
                  );
                }
                if (opens) {
                  return (
                    <div
                      key={l.id}
                      className="rounded-lg border bg-gray-50 p-4 text-gray-500"
                    >
                      {row}
                      <p className="mt-1 text-sm">
                        🔒 Opens on{" "}
                        {opens.toLocaleDateString(undefined, {
                          day: "numeric",
                          month: "long",
                          year: "numeric",
                        })}
                      </p>
                    </div>
                  );
                }
                if (isExam && !examReady) {
                  return (
                    <div
                      key={l.id}
                      className="rounded-lg border bg-gray-50 p-4 text-gray-500"
                    >
                      {row}
                      <p className="mt-1 text-sm">
                        🔒 Opens after you complete all lessons above.
                      </p>
                    </div>
                  );
                }
                return (
                  <Link
                    key={l.id}
                    href={`/courses/${id}/lessons/${l.id}`}
                    className="block rounded-lg border bg-white p-4 hover:border-blue-800"
                  >
                    {row}
                  </Link>
                );
              })}
            </div>

            {page.isDemo && (
              <Link
                href="/signup"
                className="mt-6 inline-block rounded bg-blue-800 px-5 py-3 font-semibold text-white"
              >
                Create a free account to unlock everything
              </Link>
            )}
          </div>
        )}
      </div>
    </main>
  );
}