"use client";

import { useEffect, useState, type ReactNode } from "react";
import Link from "next/link";
import { supabase } from "@/lib/supabase";
import { SITE } from "@/lib/site";

type Item = { id: string; title: string; item_type: string };
type ModuleItem = { id: string; title: string; position: number };

type Info = {
  moduleId: string;
  items: Item[];
  done: string[];
  nextModule: ModuleItem | null;
  isDemo: boolean;
  loggedIn: boolean;
};

export default function LessonNav({
  courseId,
  lessonId,
  variant,
}: {
  courseId: string;
  lessonId: string;
  variant: "top" | "bottom";
}) {
  const [info, setInfo] = useState<Info | null>(null);
  const [tick, setTick] = useState(0);

  useEffect(() => {
    function onProgress() {
      setTick((t) => t + 1);
    }
    window.addEventListener("lesson-progress", onProgress);
    return () => window.removeEventListener("lesson-progress", onProgress);
  }, []);

  useEffect(() => {
    async function load() {
      const { data: lesson } = await supabase
        .from("lessons")
        .select("module_id")
        .eq("id", lessonId)
        .maybeSingle();
      const moduleId = lesson?.module_id as string | null | undefined;
      if (!moduleId) {
        setInfo(null);
        return;
      }

      const { data: sess } = await supabase.auth.getSession();
      const user = sess.session?.user;

      const [lessonsRes, modulesRes] = await Promise.all([
        supabase
          .from("lessons")
          .select("id, title, item_type, position")
          .eq("module_id", moduleId)
          .eq("is_published", true)
          .order("position"),
        supabase
          .from("modules")
          .select("id, title, position")
          .eq("course_id", courseId)
          .eq("is_published", true)
          .order("position"),
      ]);

      const raw = (lessonsRes.data ?? []) as Item[];
      const items: Item[] = [
        ...raw.filter((l) => l.item_type !== "exam"),
        ...raw.filter((l) => l.item_type === "exam"),
      ].map((l) => ({ id: l.id, title: l.title, item_type: l.item_type }));

      const modules = (modulesRes.data ?? []) as ModuleItem[];
      const at = modules.findIndex((m) => m.id === moduleId);
      const nextModule = at >= 0 ? (modules[at + 1] ?? null) : null;

      let done: string[] = [];
      if (user && items.length > 0) {
        const { data: prog } = await supabase
          .from("lesson_progress")
          .select("lesson_id")
          .eq("user_id", user.id)
          .in(
            "lesson_id",
            items.map((i) => i.id)
          );
        done = (prog ?? []).map((p) => p.lesson_id as string);
      }

      setInfo({
        moduleId,
        items,
        done,
        nextModule,
        isDemo: user?.email === SITE.demoEmail,
        loggedIn: !!user,
      });
    }
    load();
  }, [courseId, lessonId, tick]);

  if (!info) return null;

  const index = info.items.findIndex((i) => i.id === lessonId);
  if (index < 0) return null;

  const current = info.items[index];
  const prev = index > 0 ? info.items[index - 1] : null;
  const next = index < info.items.length - 1 ? info.items[index + 1] : null;
  const doneSet = new Set(info.done);
  const currentDone = info.isDemo || doneSet.has(lessonId);

  const lessonHref = (id: string) => `/courses/${courseId}/lessons/${id}`;
  const moduleHref = `/courses/${courseId}/modules/${info.moduleId}`;

  if (variant === "top") {
    return (
      <div className="mt-3 flex flex-wrap gap-4 text-sm">
        <Link href={moduleHref} className="text-blue-800 underline">
          ← Back to module
        </Link>
        {prev && (
          <Link href={lessonHref(prev.id)} className="text-blue-800 underline">
            ← Previous: {prev.title}
          </Link>
        )}
      </div>
    );
  }

  if (!info.loggedIn) return null;

  if (info.isDemo) {
    return (
      <div className="mt-10 flex flex-wrap items-center justify-between gap-3 border-t pt-6">
        <div>
          {prev && (
            <Link
              href={lessonHref(prev.id)}
              className="inline-block rounded border border-blue-800 px-5 py-3 font-semibold text-blue-800"
            >
              ← Previous lesson
            </Link>
          )}
        </div>
        <Link
          href={`/signup?next=/courses/${courseId}`}
          className="ml-auto inline-block rounded bg-blue-800 px-5 py-3 font-semibold text-white"
        >
          Enroll to continue learning
        </Link>
      </div>
    );
  }

  const greenButton =
    "inline-block rounded bg-blue-800 px-5 py-3 font-semibold text-white";

  let right: ReactNode = null;
  if (next) {
    const nextIsExam = next.item_type === "exam";
    const othersDone =
      info.isDemo ||
      info.items
        .filter((i) => i.item_type !== "exam")
        .every((i) => doneSet.has(i.id));
    if (!currentDone) {
      right = (
        <p className="text-sm text-gray-500">Complete this lesson to continue.</p>
      );
    } else if (nextIsExam && !othersDone) {
      right = (
        <p className="text-sm text-gray-500">
          Complete all lessons above to open the final exam.
        </p>
      );
    } else {
      right = (
        <Link href={lessonHref(next.id)} className={greenButton}>
          {nextIsExam ? "Take the final exam →" : "Next lesson →"}
        </Link>
      );
    }
  } else if (current.item_type === "exam") {
    if (!currentDone) {
      right = (
        <p className="text-sm text-gray-500">
          Pass the exam to open the next module.
        </p>
      );
    } else if (info.nextModule) {
      right = (
        <Link
          href={`/courses/${courseId}/modules/${info.nextModule.id}`}
          className={greenButton}
        >
          Next module: {info.nextModule.title} →
        </Link>
      );
    } else {
      right = (
        <Link href={`/courses/${courseId}`} className={greenButton}>
          🎉 Course complete. Back to course
        </Link>
      );
    }
  } else if (!currentDone) {
    right = (
      <p className="text-sm text-gray-500">Complete this lesson to continue.</p>
    );
  } else {
    right = (
      <Link
        href={moduleHref}
        className="inline-block rounded border border-blue-800 px-5 py-3 font-semibold text-blue-800"
      >
        Back to module
      </Link>
    );
  }

  return (
    <div className="mt-10 flex flex-wrap items-center justify-between gap-3 border-t pt-6">
      <div>
        {prev && (
          <Link
            href={lessonHref(prev.id)}
            className="inline-block rounded border border-blue-800 px-5 py-3 font-semibold text-blue-800"
          >
            ← Previous lesson
          </Link>
        )}
      </div>
      <div className="ml-auto text-right">{right}</div>
    </div>
  );
}