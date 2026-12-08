"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { supabase } from "@/lib/supabase";
import { SITE } from "@/lib/site";

type Profile = {
  user_id: string;
  full_name: string | null;
  email: string | null;
  country: string | null;
  city: string | null;
  created_at: string;
};
type Enr = { user_id: string; course_id: string; status: string; created_at: string };
type Prog = { user_id: string; lesson_id: string };
type Att = { user_id: string; lesson_id: string; passed: boolean };

export default function LearnersPage() {
  const [state, setState] = useState<"loading" | "denied" | "ok">("loading");
  const [meId, setMeId] = useState("");
  const [profiles, setProfiles] = useState<Profile[]>([]);
  const [enrollments, setEnrollments] = useState<Enr[]>([]);
  const [courses, setCourses] = useState<{ id: string; title: string }[]>([]);
  const [lessons, setLessons] = useState<{ id: string; course_id: string }[]>([]);
  const [progress, setProgress] = useState<Prog[]>([]);
  const [attempts, setAttempts] = useState<Att[]>([]);
  const [query, setQuery] = useState("");
  const [notice, setNotice] = useState("");

  async function load() {
    const [p, e, c, l, pr, a] = await Promise.all([
      supabase
        .from("profiles")
        .select("user_id, full_name, email, country, city, created_at")
        .order("created_at", { ascending: false })
        .limit(1000),
      supabase.from("enrollments").select("user_id, course_id, status, created_at"),
      supabase.from("courses").select("id, title"),
      supabase.from("lessons").select("id, course_id").eq("is_published", true),
      supabase.from("lesson_progress").select("user_id, lesson_id").limit(5000),
      supabase.from("exam_attempts").select("user_id, lesson_id, passed"),
    ]);
    setProfiles((p.data ?? []) as Profile[]);
    setEnrollments((e.data ?? []) as Enr[]);
    setCourses((c.data ?? []) as { id: string; title: string }[]);
    setLessons((l.data ?? []) as { id: string; course_id: string }[]);
    setProgress((pr.data ?? []) as Prog[]);
    setAttempts((a.data ?? []) as Att[]);
  }

  useEffect(() => {
    async function check() {
      const { data } = await supabase.auth.getSession();
      const user = data.session?.user;
      if (!user) {
        setState("denied");
        return;
      }
      setMeId(user.id);
      const { data: role } = await supabase
        .from("user_roles")
        .select("role")
        .eq("user_id", user.id)
        .maybeSingle();
      if (role?.role === "instructor") {
        setState("ok");
        load();
      } else {
        setState("denied");
      }
    }
    check();
  }, []);

  async function deleteLearner(userId: string, name: string) {
    if (!window.confirm("Permanently delete the account of " + name + ", with their progress and exam results? This cannot be undone.")) return;
    const { error } = await supabase.rpc("delete_learner", { p_user: userId });
    if (error) {
      setNotice("Error: " + error.message);
      return;
    }
    setNotice("Account deleted.");
    await load();
  }

  async function reinstate(userId: string, courseId: string, name: string, course: string) {
    if (
      !window.confirm(
        `Reinstate ${name} in "${course}"? Their failed exam attempts will be cleared.`
      )
    )
      return;
    const { error } = await supabase.rpc("reinstate_learner", {
      p_user: userId,
      p_course: courseId,
    });
    if (error) {
      setNotice("Error: " + error.message);
      return;
    }
    setNotice("Learner reinstated.");
    await load();
  }

  if (state === "loading") {
    return <main className="p-6 text-gray-600">Checking access...</main>;
  }
  if (state === "denied") {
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

  const everyone = profiles.filter(
    (p) => p.email !== SITE.demoEmail && p.user_id !== meId
  );
  const q = query.trim().toLowerCase();
  const shown = everyone.filter(
    (p) =>
      !q ||
      (p.full_name ?? "").toLowerCase().includes(q) ||
      (p.email ?? "").toLowerCase().includes(q) ||
      (p.country ?? "").toLowerCase().includes(q)
  );
  const enrolledUsers = new Set(
    enrollments.filter((e) => e.status === "active").map((e) => e.user_id)
  );
  const removedUsers = new Set(
    enrollments.filter((e) => e.status === "removed").map((e) => e.user_id)
  );

  return (
    <main className="min-h-screen bg-slate-50 p-6 text-gray-900">
      <div className="mx-auto max-w-3xl">
        <Link href="/instructor" className="text-blue-800 underline">
          ← Instructor Dashboard
        </Link>
        <h1 className="mt-4 text-3xl font-bold">Learners</h1>
        <p className="mt-2 text-gray-600">
          {everyone.length} registered · {everyone.filter((p) => enrolledUsers.has(p.user_id)).length}{" "}
          enrolled · {everyone.filter((p) => removedUsers.has(p.user_id)).length} removed. Please
          keep these personal details private.
        </p>
        <input
          className="mt-4 w-full rounded border p-2"
          placeholder="Search by name, email or country"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
        />
        {notice && <p className="mt-4 rounded bg-blue-50 p-3 text-blue-900">{notice}</p>}

        <div className="mt-6 space-y-3">
          {shown.length === 0 && <p className="text-gray-500">No learners found.</p>}
          {shown.map((p) => {
            const mine = enrollments.filter((e) => e.user_id === p.user_id);
            const name = p.full_name || "(no name)";
            return (
              <div key={p.user_id} className="rounded-lg border bg-white p-4">
                <div className="flex items-start justify-between gap-2">
                  <p className="font-semibold">{name}</p>
                  <button
                    type="button"
                    onClick={() => deleteLearner(p.user_id, name)}
                    className="rounded border border-red-600 px-2 py-1 text-xs font-semibold text-red-700"
                  >
                    Delete account
                  </button>
                </div>
                <p className="text-sm text-gray-600">
                  {p.email ?? "no email"} ·{" "}
                  {[p.city, p.country].filter(Boolean).join(", ") || "No location"} · joined{" "}
                  {new Date(p.created_at).toLocaleDateString()}
                </p>
                {mine.length === 0 && (
                  <p className="mt-2 text-sm text-gray-500">Registered, not enrolled yet.</p>
                )}
                <div className="mt-2 space-y-2">
                  {mine.map((e) => {
                    const course = courses.find((c) => c.id === e.course_id)?.title ?? "Course";
                    const ids = new Set(
                      lessons.filter((l) => l.course_id === e.course_id).map((l) => l.id)
                    );
                    const done = progress.filter(
                      (x) => x.user_id === p.user_id && ids.has(x.lesson_id)
                    ).length;
                    const att = attempts.filter(
                      (x) => x.user_id === p.user_id && ids.has(x.lesson_id)
                    );
                    const percent = ids.size > 0 ? Math.round((done / ids.size) * 100) : 0;
                    return (
                      <div
                        key={e.course_id}
                        className="flex flex-wrap items-center justify-between gap-2 rounded bg-slate-50 p-2"
                      >
                        <div>
                          <p className="text-sm font-semibold">{course}</p>
                          <p className="text-sm text-gray-600">
                            {done} of {ids.size} lessons ({percent}%) · exam attempts:{" "}
                            {att.length} ({att.filter((x) => x.passed).length} passed) · enrolled{" "}
                            {new Date(e.created_at).toLocaleDateString()}
                          </p>
                        </div>
                        <div className="flex items-center gap-2">
                          <span
                            className={
                              e.status === "removed"
                                ? "rounded bg-red-50 px-2 py-1 text-sm text-red-700"
                                : "rounded bg-green-50 px-2 py-1 text-sm text-green-800"
                            }
                          >
                            {e.status}
                          </span>
                          {e.status === "removed" && (
                            <button
                              type="button"
                              onClick={() => reinstate(p.user_id, e.course_id, name, course)}
                              className="rounded bg-blue-800 px-3 py-1 text-sm font-semibold text-white"
                            >
                              Reinstate
                            </button>
                          )}
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </main>
  );
}