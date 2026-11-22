"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { supabase } from "@/lib/supabase";
import { SITE } from "@/lib/site";

const REASONS: Record<string, string> = {
  login: "Please log in to track your progress.",
  not_enrolled: "Please enroll in the course first.",
  locked: "This module is locked. Pass the previous module's exam first.",
  has_exercise: "Complete this lesson by passing its exercise.",
  exam: "Complete this by taking the exam.",
};

export default function CompleteButton({
  lessonId,
  itemType,
}: {
  lessonId: string;
  itemType: string;
}) {
  const [state, setState] = useState<"loading" | "hidden" | "guest" | "ready">(
    "loading"
  );
  const [isDemo, setIsDemo] = useState(false);
  const [done, setDone] = useState(false);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");

  useEffect(() => {
    async function load() {
      if (itemType === "exam") {
        setState("hidden");
        return;
      }
      const { count } = await supabase
        .from("quiz_questions")
        .select("id", { count: "exact", head: true })
        .eq("lesson_id", lessonId);
      if ((count ?? 0) > 0) {
        setState("hidden");
        return;
      }
      const { data } = await supabase.auth.getSession();
      const user = data.session?.user;
      if (!user) {
        setState("guest");
        return;
      }
      setIsDemo(user.email === SITE.demoEmail);
      const { data: row } = await supabase
        .from("lesson_progress")
        .select("lesson_id")
        .eq("user_id", user.id)
        .eq("lesson_id", lessonId)
        .maybeSingle();
      setDone(!!row);
      setState("ready");
    }
    load();
  }, [lessonId, itemType]);

  async function complete() {
    setMessage("");
    if (isDemo) {
      setMessage("Demo mode: progress is not saved. Sign up to track your own progress.");
      return;
    }
    setBusy(true);
    const { data, error } = await supabase.rpc("complete_lesson", {
      p_lesson_id: lessonId,
    });
    setBusy(false);
    if (error || !data) {
      setMessage("Could not save your progress. Please try again.");
      return;
    }
    if (data.ok === false) {
      setMessage(REASONS[data.reason] ?? "Could not save your progress.");
      return;
    }
    setDone(true);
    window.dispatchEvent(new Event("lesson-progress"));
  }

  if (state === "loading" || state === "hidden") return null;

  if (state === "guest") {
    return (
      <p className="mt-6 text-gray-600">
        <Link href="/login" className="text-amber-700 underline">
          Log in
        </Link>{" "}
        to track your progress.
      </p>
    );
  }

  return (
    <div className="mt-6">
      {done ? (
        <p className="font-semibold text-green-700">✓ Completed</p>
      ) : (
        <button
          type="button"
          onClick={complete}
          disabled={busy}
          className="rounded bg-green-600 px-5 py-3 font-semibold text-white disabled:opacity-50"
        >
          {busy ? "Saving..." : "Mark as complete"}
        </button>
      )}
      {message && <p className="mt-2 text-sm text-amber-800">{message}</p>}
    </div>
  );
}