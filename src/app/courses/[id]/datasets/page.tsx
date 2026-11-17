import { Suspense } from "react";
import Link from "next/link";
import { supabase } from "@/lib/supabase";

const KIND_LABELS: Record<string, string> = {
  dataset: "Dataset",
  notebook: "Notebook",
  pdf: "PDF",
  other: "File",
};

async function DatasetList({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;

  const { data: course } = await supabase
    .from("courses")
    .select("id, title")
    .eq("id", id)
    .eq("is_published", true)
    .single();

  if (!course) {
    return <p className="mt-6 text-gray-600">Course not found.</p>;
  }

  const { data: resources } = await supabase
    .from("resources")
    .select("id, title, kind, file_path")
    .eq("course_id", id)
    .eq("is_published", true)
    .order("created_at");

  return (
    <div>
      <Link href={`/courses/${id}`} className="text-amber-700 underline">
        ← Back to course
      </Link>
      <h1 className="mt-4 text-3xl font-bold">Datasets and files</h1>
      <p className="mt-2 text-gray-600">
        Everything you can download for {course.title}.
      </p>

      <div className="mt-6 space-y-2">
        {resources && resources.length > 0 ? (
          resources.map((r) => {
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
          })
        ) : (
          <p className="text-gray-500">No files yet.</p>
        )}
      </div>
    </div>
  );
}

export default function DatasetsPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  return (
    <main className="min-h-screen bg-amber-50 p-6 text-gray-900">
      <div className="mx-auto max-w-3xl">
        <Suspense fallback={<p className="text-gray-500">Loading...</p>}>
          <DatasetList params={params} />
        </Suspense>
      </div>
    </main>
  );
}