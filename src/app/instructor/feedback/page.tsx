"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { supabase } from "@/lib/supabase";
import { SITE } from "@/lib/site";

type Msg = {
  id: string;
  kind: string;
  message: string;
  name: string | null;
  email: string | null;
  page: string | null;
  status: string;
  created_at: string;
};

const KIND_LABELS: Record<string, string> = {
  question: "Question",
  problem: "Problem",
  suggestion: "Suggestion",
  other: "Other",
};

export default function FeedbackInbox() {
  const [state, setState] = useState<"loading" | "denied" | "ok">("loading");
  const [items, setItems] = useState<Msg[]>([]);
  const [showAll, setShowAll] = useState(false);
  const [notice, setNotice] = useState("");

  async function load() {
    const { data } = await supabase
      .from("feedback_messages")
      .select("id, kind, message, name, email, page, status, created_at")
      .order("created_at", { ascending: false })
      .limit(200);
    setItems((data ?? []) as Msg[]);
  }

  useEffect(() => {
    async function check() {
      const { data } = await supabase.auth.getSession();
      const user = data.session?.user;
      if (!user) {
        setState("denied");
        return;
      }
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

  async function setStatus(id: string, status: string) {
    const { error } = await supabase
      .from("feedback_messages")
      .update({ status })
      .eq("id", id);
    if (error) {
      setNotice("Error: " + error.message);
      return;
    }
    await load();
  }

  async function remove(id: string) {
    if (!window.confirm("Delete this message?")) return;
    const { error } = await supabase.from("feedback_messages").delete().eq("id", id);
    if (error) {
      setNotice("Error: " + error.message);
      return;
    }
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

  const shown = showAll ? items : items.filter((m) => m.status !== "done");
  const newCount = items.filter((m) => m.status === "new").length;
  const ghost =
    "rounded border border-blue-800 px-3 py-1 text-sm font-semibold text-blue-800";

  return (
    <main className="min-h-screen bg-slate-50 p-6 text-gray-900">
      <div className="mx-auto max-w-3xl">
        <Link href="/instructor" className="text-blue-800 underline">
          ← Instructor Dashboard
        </Link>
        <h1 className="mt-4 text-3xl font-bold">Messages</h1>
        <p className="mt-2 text-gray-600">
          {newCount} new. These contain personal details, so please keep them private.
        </p>
        <label className="mt-3 flex items-center gap-2">
          <input
            type="checkbox"
            checked={showAll}
            onChange={(e) => setShowAll(e.target.checked)}
          />
          Show finished messages too
        </label>
        {notice && <p className="mt-4 rounded bg-blue-50 p-3 text-blue-900">{notice}</p>}

        <div className="mt-6 space-y-3">
          {shown.length === 0 && <p className="text-gray-500">No messages.</p>}
          {shown.map((m) => (
            <div key={m.id} className="rounded-lg border bg-white p-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <p className="text-sm text-gray-600">
                  <span className="rounded bg-gray-100 px-2 py-1 text-xs text-gray-700">
                    {KIND_LABELS[m.kind] ?? m.kind}
                  </span>{" "}
                  {m.name || "Anonymous"}
                  {m.email ? ` · ${m.email}` : ""} ·{" "}
                  {new Date(m.created_at).toLocaleString()}
                  {m.page ? ` · from ${m.page}` : ""}
                </p>
                <span
                  className={
                    "rounded px-2 py-1 text-xs " +
                    (m.status === "new"
                      ? "bg-blue-100 text-blue-900"
                      : m.status === "read"
                        ? "bg-gray-100 text-gray-700"
                        : "bg-green-50 text-green-800")
                  }
                >
                  {m.status}
                </span>
              </div>
              <p className="mt-3 whitespace-pre-wrap">{m.message}</p>
              <div className="mt-3 flex flex-wrap gap-2">
                {m.email && (
                  <a
                    className={ghost}
                    href={`mailto:${m.email}?subject=${encodeURIComponent(
                      "Re: your message to " + SITE.name
                    )}`}
                  >
                    Reply by email
                  </a>
                )}
                {m.status !== "read" && m.status !== "done" && (
                  <button type="button" className={ghost} onClick={() => setStatus(m.id, "read")}>
                    Mark read
                  </button>
                )}
                {m.status !== "done" && (
                  <button type="button" className={ghost} onClick={() => setStatus(m.id, "done")}>
                    Mark done
                  </button>
                )}
                <button
                  type="button"
                  className="rounded border border-red-600 px-3 py-1 text-sm font-semibold text-red-700"
                  onClick={() => remove(m.id)}
                >
                  Delete
                </button>
              </div>
            </div>
          ))}
        </div>
      </div>
    </main>
  );
}