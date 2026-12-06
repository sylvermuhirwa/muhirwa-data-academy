"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { supabase } from "@/lib/supabase";
import { SITE } from "@/lib/site";

export default function EnrollButton({
  courseId,
  priceRwf,
  locked = false,
}: {
  courseId: string;
  priceRwf: number;
  locked?: boolean;
}) {
  const [state, setState] = useState<"loading" | "guest" | "ready">("loading");
  const [userId, setUserId] = useState("");
  const [isDemo, setIsDemo] = useState(false);
  const [status, setStatus] = useState<"none" | "active" | "removed">("none");
  const [prereq, setPrereq] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");

  useEffect(() => {
    async function load() {
      const { data } = await supabase.auth.getSession();
      const user = data.session?.user;
      const demo = user?.email === SITE.demoEmail;
      let current: "none" | "active" | "removed" = "none";

      if (user) {
        setUserId(user.id);
        setIsDemo(demo);
        if (!demo) {
          const { data: row } = await supabase
            .from("enrollments")
            .select("status")
            .eq("user_id", user.id)
            .eq("course_id", courseId)
            .maybeSingle();
          if (row) current = row.status === "removed" ? "removed" : "active";
          setStatus(current);
        }
      }

      if (!demo && current === "none") {
        const { data: check } = await supabase.rpc("can_enroll", {
          p_course: courseId,
        });
        if (check && check.ok === false && check.reason === "prerequisite") {
          setPrereq((check.title as string) || "the previous course");
        }
      }
      setState(user ? "ready" : "guest");
    }
    load();
  }, [courseId]);

  async function enroll() {
    setMessage("");
    setBusy(true);
    const { error } = await supabase
      .from("enrollments")
      .insert({ user_id: userId, course_id: courseId });
    setBusy(false);
    if (error) {
      setMessage("Could not enroll. Please try again.");
      return;
    }
    window.location.assign(`/courses/${courseId}`);
  }

  const blue =
    "inline-block rounded bg-blue-800 px-5 py-3 font-semibold text-white";

  if (state === "loading") return <div className="h-12" />;

  if (isDemo) {
    return locked ? (
      <Link href="/signup" className={blue}>
        Create account to unlock
      </Link>
    ) : (
      <Link href={`/courses/${courseId}`} className={blue}>
        Open course
      </Link>
    );
  }

  if (status === "active") {
    return (
      <Link href={`/courses/${courseId}`} className={blue}>
        Open course
      </Link>
    );
  }

  if (status === "removed") {
    return (
      <p className="max-w-xs text-sm text-red-700">
        You were removed from this course after using all exam attempts. Please
        contact the instructor.
      </p>
    );
  }

  if (prereq) {
    return (
      <p className="max-w-xs text-sm text-gray-600">
        🔒 Complete &quot;{prereq}&quot; first to unlock this course.
      </p>
    );
  }

  if (state === "guest") {
    return (
      <Link href={`/login?next=/courses/${courseId}`} className={blue}>
        Enroll
      </Link>
    );
  }

  if (priceRwf > 0) {
    return <p className="text-sm text-gray-600">Payment is coming soon.</p>;
  }

  return (
    <div>
      <button
        type="button"
        onClick={enroll}
        disabled={busy}
        className={blue + " disabled:opacity-50"}
      >
        {busy ? "Enrolling..." : "Enroll"}
      </button>
      {message && <p className="mt-2 max-w-xs text-sm text-blue-900">{message}</p>}
    </div>
  );
}