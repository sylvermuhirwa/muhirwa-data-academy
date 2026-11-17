import { Suspense } from "react";
import Link from "next/link";
import { supabase } from "@/lib/supabase";

const TYPE_LABELS: Record<string, string> = {
  video: "Video",
  slides: "Slides",
  reading: "Reading",
  exercise: "Exercise",
  quiz: "Quiz",
};

type LessonItem = {
  id: string;
  title: string;
  position: number;
  is_free: boolean;
  item_type: string;
  module_id: string | null;
};

function LessonLink({ courseId, lesson }: { courseId: string; lesson: LessonItem }) {
  return (
    <Link
      href={`/courses/${courseId}/lessons/${lesson.id}`}
      className="flex flex-wrap items-center gap-2 border-t bg-white px-4 py-3 hover:bg-amber-50"
    >
      <span className="font-semibold">{lesson.title}</span>
      <span className="rounded bg-gray-100 px-2 py-1 text-xs text-gray-700">
        {TYPE_LABELS[lesson.item_type] ?? lesson.item_type}
      </span>
      {lesson.is_free && (
        <span className="rounded bg-green-100 px-2 py-1 text-xs text-green-800">
          Free preview
        </span>
      )}
    </Link>
  );
}

async function CourseDetails({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;

  const { data: course } = await supabase
    .from("courses")
    .select("id, title, description, price_rwf")
    .eq("id", id)
    .eq("is_published", true)
    .single();

  if (!course) {
    return <p className="mt-6 text-gray-600">Course not found.</p>;
  }

  const { data: modules } = await supabase
    .from("modules")
    .select("id, title, position")
    .eq("course_id", id)
    .eq("is_published", true)
    .order("position");

  const { data: lessonData } = await supabase
    .from("lessons")
    .select("id, title, position, is_free, item_type, module_id")
    .eq("course_id", id)
    .eq("is_published", true)
    .order("position");

  const lessons = (lessonData ?? []) as LessonItem[];
  const moduleList = modules ?? [];
  const moduleIds = new Set(moduleList.map((m) => m.id));
  const looseLessons = lessons.filter(
    (l) => !l.module_id || !moduleIds.has(l.module_id)
  );

  return (
    <div>
      <h1 className="mt-4 text-3xl font-bold">{course.title}</h1>
      <p className="mt-2 text-gray-600">{course.description}</p>
      <p className="mt-3 font-semibold text-amber-700">
        {course.price_rwf === 0 ? "Free" : `${course.price_rwf} RWF`}
      </p>

      <Link
        href={`/courses/${id}/datasets`}
        className="mt-6 inline-block rounded border border-amber-600 px-4 py-2 font-semibold text-amber-700"
      >
        Datasets and files
      </Link>

      <h2 className="mt-8 text-xl font-semibold">Course content</h2>

      <div className="mt-3 space-y-3">
        {moduleList.map((m, index) => {
          const items = lessons.filter((l) => l.module_id === m.id);
          return (
            <details
              key={m.id}
              open={index === 0}
              className="overflow-hidden rounded-lg border bg-white"
            >
              <summary className="cursor-pointer px-4 py-4 text-lg font-semibold">
                {m.position}. {m.title}
                <span className="ml-2 text-sm font-normal text-gray-500">
                  ({items.length} {items.length === 1 ? "item" : "items"})
                </span>
              </summary>
              {items.length > 0 ? (
                items.map((lesson) => (
                  <LessonLink key={lesson.id} courseId={id} lesson={lesson} />
                ))
              ) : (
                <p className="border-t px-4 py-3 text-gray-500">
                  No items in this module yet.
                </p>
              )}
            </details>
          );
        })}

        {looseLessons.length > 0 && (
          <details
            open={moduleList.length === 0}
            className="overflow-hidden rounded-lg border bg-white"
          >
            <summary className="cursor-pointer px-4 py-4 text-lg font-semibold">
              Other lessons
            </summary>
            {looseLessons.map((lesson) => (
              <LessonLink key={lesson.id} courseId={id} lesson={lesson} />
            ))}
          </details>
        )}

        {moduleList.length === 0 && looseLessons.length === 0 && (
          <p className="text-gray-500">No lessons yet.</p>
        )}
      </div>
    </div>
  );
}

export default function CoursePage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  return (
    <main className="min-h-screen bg-amber-50 p-6 text-gray-900">
      <div className="mx-auto max-w-3xl">
        <Link href="/" className="text-amber-700 underline">
          ← All courses
        </Link>
        <Suspense fallback={<p className="mt-4 text-gray-500">Loading...</p>}>
          <CourseDetails params={params} />
        </Suspense>
      </div>
    </main>
  );
}