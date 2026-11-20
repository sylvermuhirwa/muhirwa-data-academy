"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { supabase } from "@/lib/supabase";
import { SITE } from "@/lib/site";

export default function CompleteButton({ lessonId }: { lessonId: string }) {
  const [state, setState] = useState<"loading" | "guest" | "ready">("loading");
  const [userId, setUserId] = useState("");
  const [isDemo, setIsDemo] = useState(false);
  const [done, setDone] = useState(false);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");

  useEffect(() => {
    async function load() {
      const { data } = await supabase.auth.getSession();
      const user = data.session?.user;
      if (!user) {
        setState("guest");
        return;
      }
      setUserId(user.id);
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
  }, [lessonId]);

  async function toggle() {
    setMessage("");
    if (isDemo) {
      setMessage("Demo mode: progress is not saved. Sign up to track your own progress.");
      return;
    }
    setBusy(true);
    if (done) {
      const { error } = await supabase
        .from("lesson_progress")
        .delete()
        .eq("user_id", userId)
        .eq("lesson_id", lessonId);
      if (error) setMessage("Error: " + error.message);
      else setDone(false);
    } else {
      const { error } = await supabase
        .from("lesson_progress")
        .insert({ user_id: userId, lesson_id: lessonId });
      if (error) setMessage("Error: " + error.message);
      else setDone(true);
    }
    setBusy(false);
  }

  if (state === "loading") return null;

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
      <button
        type="button"
        onClick={toggle}
        disabled={busy}
        className={
          done
            ? "rounded border border-green-600 bg-green-50 px-5 py-3 font-semibold text-green-800 disabled:opacity-50"
            : "rounded bg-green-600 px-5 py-3 font-semibold text-white disabled:opacity-50"
        }
      >
        {done ? "Completed (click to undo)" : "Mark as complete"}
      </button>
      {message && <p className="mt-2 text-sm text-amber-800">{message}</p>}
    </div>
  );
}