"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { supabase } from "@/lib/supabase";

type Row = {
  user_id: string;
  course_id: string;
  status: string;
  created_at: string;
  name: string;
  country: string;
  city: string;
  course: string;
};

export default function LearnersPage() {
  const [status, setStatus] = useState<"loading" | "denied" | "ok">("loading");
  const [rows, setRows] = useState<Row[]>([]);
  const [notice, setNotice] = useState("");

  async function load() {
    const { data: en } = await supabase
      .from("enrollments")
      .select("user_id, course_id, status, created_at")
      .order("created_at", { ascending: false });
    const list = en ?? [];
    const userIds = Array.from(new Set(list.map((e) => e.user_id as string)));
    const courseIds = Array.from(new Set(list.map((e) => e.course_id as string)));

    const profiles =
      userIds.length > 0
        ? ((
            await supabase
              .from("profiles")
              .select("user_id, full_name, country, city")
              .in("user_id", userIds)
          ).data ?? [])
        : [];
    const courses =
      courseIds.length > 0
        ? ((await supabase.from("courses").select("id, title").in("id", courseIds)).data ?? [])
        : [];

    setRows(
      list.map((e) => {
        const p = profiles.find((x) => x.user_id === e.user_id);
        const c = courses.find((x) => x.id === e.course_id);
        return {
          user_id: e.user_id as string,
          course_id: e.course_id as string,
          status: e.status as string,
          created_at: e.created_at as string,
          name: (p?.full_name as string | null) ?? "(no name)",
          country: (p?.country as string | null) ?? "",
          city: (p?.city as string | null) ?? "",
          course: (c?.title as string | null) ?? "",
        };
      })
    );
  }

  useEffect(() => {
    async function check() {
      const { data } = await supabase.auth.getSession();
      const user = data.session?.user;
      if (!user) {
        setStatus("denied");
        return;
      }
      const { data: role } = await supabase
        .from("user_roles")
        .select("role")
        .eq("user_id", user.id)
        .maybeSingle();
      if (role?.role === "instructor") {
        setStatus("ok");
        load();
      } else {
        setStatus("denied");
      }
    }
    check();
  }, []);

  async function reinstate(r: Row) {
    if (
      !window.confirm(
        `Reinstate ${r.name} in "${r.course}"? Their failed exam attempts will be cleared.`
      )
    )
      return;
    const { error } = await supabase.rpc("reinstate_learner", {
      p_user: r.user_id,
      p_course: r.course_id,
    });
    if (error) {
      setNotice("Error: " + error.message);
      return;
    }
    setNotice("Learner reinstated.");
    await load();
  }

  if (status === "loading") {
    return <main className="p-6 text-gray-600">Checking access...</main>;
  }
  if (status === "denied") {
    return (
      <main className="min-h-screen bg-slate-50 p-6 text-gray-900">
        <div className="mx-auto max-w-2xl">
          <h1 className="text-2xl font-bold">Access denied</h1>
          <p className="mt-2 text-gray-600">This page is only for instructors.</p>
          <Link href="/login" className="mt-4 inline-block text-blue-800 underline">
            Go to login
          </Link>
        </div>
      </main>
    );
  }

  return (
    <main className="min-h-screen bg-slate-50 p-6 text-gray-900">
      <div className="mx-auto max-w-3xl">
        <Link href="/instructor" className="text-blue-800 underline">
          ← Instructor Dashboard
        </Link>
        <h1 className="mt-4 text-3xl font-bold">Learners</h1>
        <p className="mt-2 text-gray-600">
          {rows.length} enrollment{rows.length === 1 ? "" : "s"}. Please keep these personal
          details private.
        </p>
        {notice && <p className="mt-4 rounded bg-blue-50 p-3 text-blue-900">{notice}</p>}
        <div className="mt-6 space-y-2">
          {rows.length === 0 && <p className="text-gray-500">No learners yet.</p>}
          {rows.map((r) => (
            <div
              key={r.user_id + r.course_id}
              className="flex flex-wrap items-center justify-between gap-2 rounded border bg-white p-3"
            >
              <div>
                <p className="font-semibold">{r.name}</p>
                <p className="text-sm text-gray-600">
                  {[r.city, r.country].filter(Boolean).join(", ") || "No location"} ·{" "}
                  {r.course} · {new Date(r.created_at).toLocaleDateString()}
                </p>
              </div>
              <div className="flex items-center gap-3">
                <span
                  className={
                    r.status === "removed"
                      ? "rounded bg-red-50 px-2 py-1 text-sm text-red-700"
                      : "rounded bg-green-50 px-2 py-1 text-sm text-green-800"
                  }
                >
                  {r.status}
                </span>
                {r.status === "removed" && (
                  <button
                    type="button"
                    onClick={() => reinstate(r)}
                    className="rounded bg-blue-800 px-3 py-1 text-sm font-semibold text-white"
                  >
                    Reinstate
                  </button>
                )}
              </div>
            </div>
          ))}
        </div>
      </div>
    </main>
  );
}