"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useParams } from "next/navigation";
import { supabase } from "@/lib/supabase";
import AuthBar from "@/components/AuthBar";
import Quiz from "@/components/Quiz";
import Tutor from "@/components/Tutor";
import CompleteButton from "@/components/CompleteButton";
import LessonNav from "@/components/LessonNav";
import { SITE } from "@/lib/site";

function toEmbedUrl(url: string | null) {
  if (!url) return null;
  const match = url.match(/(?:v=|youtu\.be\/|embed\/)([A-Za-z0-9_-]{11})/);
  return match ? `https://www.youtube.com/embed/${match[1]}` : null;
}

const KIND_LABELS: Record<string, string> = {
  dataset: "Dataset",
  notebook: "Notebook",
  pdf: "PDF",
  other: "File",
};

type Resource = { id: string; title: string; kind: string; file_path: string };

type View =
  | { kind: "loading" }
  | { kind: "guest" }
  | { kind: "notfound" }
  | { kind: "locked"; title: string; isDemo: boolean }
  | {
      kind: "ready";
      title: string;
      itemType: string;
      videoUrl: string | null;
      slidesPath: string | null;
      transcript: string | null;
      resources: Resource[];
    };

export default function LessonPage() {
  const params = useParams<{ id: string; lessonId: string }>();
  const id = params.id;
  const lessonId = params.lessonId;
  const [view, setView] = useState<View>({ kind: "loading" });

  useEffect(() => {
    async function load() {
      const { data: sess } = await supabase.auth.getSession();
      const user = sess.session?.user;
      if (!user) {
        setView({ kind: "guest" });
        return;
      }
      const isDemo = user.email === SITE.demoEmail;

      const { data: lesson } = await supabase
        .from("lessons")
        .select("id, title, item_type")
        .eq("id", lessonId)
        .eq("course_id", id)
        .eq("is_published", true)
        .maybeSingle();
      if (!lesson) {
        setView({ kind: "notfound" });
        return;
      }

      const { data: ok } = await supabase.rpc("can_access_lesson", {
        p_lesson: lessonId,
      });
      if (ok !== true) {
        setView({ kind: "locked", title: lesson.title, isDemo });
        return;
      }

      const [contentRes, resourcesRes] = await Promise.all([
        supabase
          .from("lesson_content")
          .select("video_url, slides_path, transcript")
          .eq("lesson_id", lessonId)
          .maybeSingle(),
        supabase
          .from("resources")
          .select("id, title, kind, file_path")
          .eq("lesson_id", lessonId)
          .eq("is_published", true)
          .order("created_at"),
      ]);

      setView({
        kind: "ready",
        title: lesson.title,
        itemType: lesson.item_type,
        videoUrl: contentRes.data?.video_url ?? null,
        slidesPath: contentRes.data?.slides_path ?? null,
        transcript: contentRes.data?.transcript ?? null,
        resources: (resourcesRes.data ?? []) as Resource[],
      });
    }
    load();
  }, [id, lessonId]);

  return (
    <main className="min-h-screen bg-slate-50 p-6 text-gray-900">
      <div className="mx-auto max-w-3xl">
        <AuthBar />
        <div className="flex flex-wrap gap-4">
          <Link href={`/courses/${id}`} className="text-blue-800 underline">
            ← Back to course
          </Link>
          <Link href="/" className="text-gray-600 underline">
            All courses
          </Link>
        </div>

        {view.kind === "loading" && <p className="mt-6 text-gray-500">Loading...</p>}

        {view.kind === "guest" && (
          <div className="mt-6 rounded-lg border bg-white p-5">
            <p className="font-semibold">Please log in to open this lesson.</p>
            <div className="mt-4 flex flex-wrap gap-3">
              <Link
                href={`/login?next=/courses/${id}/lessons/${lessonId}`}
                className="rounded bg-blue-800 px-5 py-3 font-semibold text-white"
              >
                Log in
              </Link>
              <Link
                href={`/signup?next=/courses/${id}`}
                className="rounded border border-blue-800 px-5 py-3 font-semibold text-blue-800"
              >
                Sign up
              </Link>
            </div>
          </div>
        )}

        {view.kind === "notfound" && (
          <p className="mt-6 text-gray-600">Lesson not found.</p>
        )}

        {view.kind === "locked" && (
          <div className="mt-6 rounded-lg border bg-white p-5">
            <h1 className="text-2xl font-bold">🔒 {view.title}</h1>
            {view.isDemo ? (
              <>
                <p className="mt-2 text-gray-600">
                  The guest preview includes only the first lesson of the first
                  module. Create a free account to continue learning.
                </p>
                <Link
                  href={`/signup?next=/courses/${id}`}
                  className="mt-4 inline-block rounded bg-blue-800 px-5 py-3 font-semibold text-white"
                >
                  Create a free account
                </Link>
              </>
            ) : (
              <>
                <p className="mt-2 text-gray-600">
                  This lesson is locked. You need to be enrolled in the course,
                  and the module must be unlocked by passing the previous
                  module&apos;s exam.
                </p>
                <Link
                  href={`/courses/${id}`}
                  className="mt-4 inline-block rounded bg-blue-800 px-5 py-3 font-semibold text-white"
                >
                  Go to the course
                </Link>
              </>
            )}
          </div>
        )}

        {view.kind === "ready" && (
          <div>
            <LessonNav courseId={id} lessonId={lessonId} variant="top" />

            <h1 className="mt-4 text-3xl font-bold">{view.title}</h1>

            {toEmbedUrl(view.videoUrl) && (
              <div className="mt-4 aspect-video overflow-hidden rounded-lg bg-black">
                <iframe
                  className="h-full w-full"
                  src={toEmbedUrl(view.videoUrl) as string}
                  allowFullScreen
                />
              </div>
            )}

            {view.slidesPath && (
              <a
                href={
                  supabase.storage.from("slides").getPublicUrl(view.slidesPath).data
                    .publicUrl
                }
                target="_blank"
                rel="noopener noreferrer"
                className="mt-4 inline-block rounded bg-blue-800 px-5 py-3 font-semibold text-white"
              >
                Open Slides (PDF)
              </a>
            )}

            {(view.itemType === "reading" || view.itemType === "exercise") &&
              view.transcript && (
                <div className="mt-6 whitespace-pre-wrap rounded-lg border bg-white p-4">
                  {view.transcript}
                </div>
              )}

            {!view.videoUrl && !view.slidesPath && !view.transcript && (
              <p className="mt-4 text-gray-500">
                Content for this item is coming soon.
              </p>
            )}

            <Quiz lessonId={lessonId} itemType={view.itemType} />

            {view.resources.length > 0 && (
              <div className="mt-8">
                <h2 className="text-xl font-semibold">Downloads</h2>
                <div className="mt-3 space-y-2">
                  {view.resources.map((r) => {
                    const url = supabase.storage
                      .from("resources")
                      .getPublicUrl(r.file_path, { download: true }).data.publicUrl;
                    return (
                      <a
                        key={r.id}
                        href={url}
                        className="flex items-center gap-3 rounded-lg border bg-white p-3 hover:border-blue-800"
                      >
                        <span className="rounded bg-gray-100 px-2 py-1 text-xs text-gray-700">
                          {KIND_LABELS[r.kind] ?? r.kind}
                        </span>
                        <span className="font-semibold">{r.title}</span>
                      </a>
                    );
                  })}
                </div>
              </div>
            )}

            <CompleteButton lessonId={lessonId} itemType={view.itemType} />

            <Tutor lessonId={lessonId} />

            <LessonNav courseId={id} lessonId={lessonId} variant="bottom" />
          </div>
        )}
      </div>
    </main>
  );
}