"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useParams } from "next/navigation";
import { supabase } from "@/lib/supabase";
import { SITE } from "@/lib/site";
import AuthBar from "@/components/AuthBar";

const KIND_LABELS: Record<string, string> = {
  dataset: "Dataset",
  notebook: "Notebook",
  pdf: "PDF",
  other: "File",
};

type Res = { id: string; title: string; kind: string; file_path: string };

export default function DatasetsPage() {
  const params = useParams<{ id: string }>();
  const id = params.id;
  const [state, setState] = useState<"loading" | "guest" | "demo" | "ready">("loading");
  const [title, setTitle] = useState("");
  const [items, setItems] = useState<Res[]>([]);

  useEffect(() => {
    async function load() {
      const { data: sess } = await supabase.auth.getSession();
      const user = sess.session?.user;
      if (!user) {
        setState("guest");
        return;
      }
      if (user.email === SITE.demoEmail) {
        setState("demo");
        return;
      }
      const { data: course } = await supabase
        .from("courses")
        .select("title")
        .eq("id", id)
        .maybeSingle();
      setTitle(course?.title ?? "");
      const { data } = await supabase
        .from("resources")
        .select("id, title, kind, file_path")
        .eq("course_id", id)
        .eq("is_published", true)
        .order("created_at");
      setItems((data ?? []) as Res[]);
      setState("ready");
    }
    load();
  }, [id]);

  return (
    <main className="min-h-screen bg-slate-50 p-6 text-gray-900">
      <div className="mx-auto max-w-3xl">
        <AuthBar />
        <Link href={`/courses/${id}`} className="text-blue-800 underline">
          ← Back to course
        </Link>
        <h1 className="mt-4 text-3xl font-bold">Datasets and files</h1>

        {state === "loading" && <p className="mt-6 text-gray-500">Loading...</p>}
        {state === "guest" && (
          <p className="mt-6 text-gray-600">
            Please{" "}
            <Link href={`/login?next=/courses/${id}/datasets`} className="text-blue-800 underline">
              log in
            </Link>{" "}
            to see the files.
          </p>
        )}
        {state === "demo" && (
          <p className="mt-6 text-gray-600">
            Downloads are for enrolled learners.{" "}
            <Link href="/signup" className="text-blue-800 underline">
              Create an account
            </Link>{" "}
            to get them.
          </p>
        )}
        {state === "ready" && (
          <div>
            <p className="mt-2 text-gray-600">
              Everything you can download for {title}.
            </p>
            <div className="mt-6 space-y-2">
              {items.length === 0 && <p className="text-gray-500">No files yet.</p>}
              {items.map((r) => {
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
      </div>
    </main>
  );
}