import { Suspense } from "react";
import Link from "next/link";
import { supabase } from "@/lib/supabase";
import Quiz from "@/components/Quiz";
import Tutor from "@/components/Tutor";
import CompleteButton from "@/components/CompleteButton";
import LessonNav from "@/components/LessonNav";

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

async function LessonDetails({
  params,
}: {
  params: Promise<{ id: string; lessonId: string }>;
}) {
  const { id, lessonId } = await params;

  const { data: lesson } = await supabase
    .from("lessons")
    .select("id, title, item_type, video_url, slides_path, transcript")
    .eq("id", lessonId)
    .eq("course_id", id)
    .eq("is_published", true)
    .single();

  if (!lesson) {
    return (
      <div>
        <Link href={`/courses/${id}`} className="text-amber-700 underline">
          ← Back to course
        </Link>
        <p className="mt-6 text-gray-600">Lesson not found.</p>
      </div>
    );
  }

  const { data: resources } = await supabase
    .from("resources")
    .select("id, title, kind, file_path")
    .eq("lesson_id", lessonId)
    .eq("is_published", true)
    .order("created_at");

  const embedUrl = toEmbedUrl(lesson.video_url);
  const slidesUrl = lesson.slides_path
    ? supabase.storage.from("slides").getPublicUrl(lesson.slides_path).data
        .publicUrl
    : null;
  const showText =
    (lesson.item_type === "reading" || lesson.item_type === "exercise") &&
    lesson.transcript;

  return (
    <div>
      <div className="flex flex-wrap gap-4">
        <Link href={`/courses/${id}`} className="text-amber-700 underline">
          ← Back to course
        </Link>
        <Link href="/" className="text-gray-600 underline">
          All courses
        </Link>
      </div>

      <LessonNav courseId={id} lessonId={lessonId} variant="top" />

      <h1 className="mt-4 text-3xl font-bold">{lesson.title}</h1>

      {embedUrl && (
        <div className="mt-4 aspect-video overflow-hidden rounded-lg bg-black">
          <iframe className="h-full w-full" src={embedUrl} allowFullScreen />
        </div>
      )}

      {slidesUrl && (
        <a
          href={slidesUrl}
          target="_blank"
          rel="noopener noreferrer"
          className="mt-4 inline-block rounded bg-amber-600 px-5 py-3 font-semibold text-white"
        >
          Open Slides (PDF)
        </a>
      )}

      {showText && (
        <div className="mt-6 whitespace-pre-wrap rounded-lg border bg-white p-4">
          {lesson.transcript}
        </div>
      )}

      {!embedUrl && !slidesUrl && !showText && (
        <p className="mt-4 text-gray-500">Content for this item is coming soon.</p>
      )}

      <Quiz lessonId={lessonId} itemType={lesson.item_type} />

      <CompleteButton lessonId={lessonId} itemType={lesson.item_type} />


      {resources && resources.length > 0 && (
        <div className="mt-8">
          <h2 className="text-xl font-semibold">Downloads</h2>
          <div className="mt-3 space-y-2">
            {resources.map((r) => {
              const url = supabase.storage
                .from("resources")
                .getPublicUrl(r.file_path, { download: true }).data.publicUrl;
              return (
                <a
                  key={r.id}
                  href={url}
                  className="flex items-center gap-3 rounded-lg border bg-white p-3 hover:border-amber-600"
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

      <Tutor lessonId={lessonId} />

      <LessonNav courseId={id} lessonId={lessonId} variant="bottom" />
    </div>
  );
}

export default function LessonPage({
  params,
}: {
  params: Promise<{ id: string; lessonId: string }>;
}) {
  return (
    <main className="min-h-screen bg-amber-50 p-6 text-gray-900">
      <div className="mx-auto max-w-3xl">
        <Suspense fallback={<p className="text-gray-500">Loading...</p>}>
          <LessonDetails params={params} />
        </Suspense>
      </div>
    </main>
  );
}