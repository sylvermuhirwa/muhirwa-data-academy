"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { supabase } from "@/lib/supabase";
import { SITE } from "@/lib/site";
import AuthBar from "@/components/AuthBar";

const KINDS: [string, string][] = [
  ["question", "A question"],
  ["problem", "A problem with the platform"],
  ["suggestion", "A suggestion to improve it"],
  ["other", "Something else"],
];

const REASONS: Record<string, string> = {
  length: "Please write a message of at least 5 characters (up to 2000).",
  email: "Please check your email address, or leave it empty.",
  busy: "We are receiving many messages right now. Please try again in a little while.",
};

export default function ContactPage() {
  const [kind, setKind] = useState("question");
  const [message, setMessage] = useState("");
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [trap, setTrap] = useState("");
  const [page, setPage] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [done, setDone] = useState(false);
  const supportEmail = String((SITE as Record<string, unknown>).supportEmail ?? "");

  useEffect(() => {
    try {
      const r = document.referrer;
      if (r) {
        const u = new URL(r);
        if (u.origin === window.location.origin) setPage(u.pathname.slice(0, 200));
      }
    } catch {
      /* ignore */
    }
    async function load() {
      const { data } = await supabase.auth.getSession();
      const user = data.session?.user;
      if (!user || user.email === SITE.demoEmail) return;
      setEmail(user.email ?? "");
      const { data: p } = await supabase
        .from("profiles")
        .select("full_name")
        .eq("user_id", user.id)
        .maybeSingle();
      if (p?.full_name) setName(p.full_name as string);
    }
    load();
  }, []);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setError("");
    if (trap) {
      setDone(true);
      return;
    }
    setBusy(true);
    const { data, error: err } = await supabase.rpc("submit_feedback", {
      p_kind: kind,
      p_message: message,
      p_name: name,
      p_email: email,
      p_page: page,
    });
    setBusy(false);
    if (err || !data) {
      setError("Could not send your message. Please try again.");
      return;
    }
    if (data.ok === false) {
      setError(REASONS[data.reason] ?? "Could not send your message.");
      return;
    }
    setDone(true);
  }

  const input = "mt-1 w-full rounded border p-2";

  return (
    <main className="min-h-screen bg-slate-50 p-6 text-gray-900">
      <div className="mx-auto max-w-xl">
        <AuthBar />
        <Link href="/" className="text-blue-800 underline">
          ← Home
        </Link>
        <h1 className="mt-4 text-3xl font-bold">Help and feedback</h1>
        <p className="mt-2 text-gray-600">
          Ask a question, report a problem, or tell us how we can improve. We read every
          message.
        </p>

        {done ? (
          <div className="mt-6 rounded-lg border bg-white p-6">
            <p className="font-semibold text-green-700">✓ Thank you. Your message was sent.</p>
            <p className="mt-2 text-gray-600">
              If you left an email address, we will reply there.
            </p>
            <Link
              href="/"
              className="mt-4 inline-block rounded bg-blue-800 px-5 py-3 font-semibold text-white"
            >
              Back to home
            </Link>
          </div>
        ) : (
          <form onSubmit={submit} className="mt-6 space-y-4 rounded-lg border bg-white p-6">
            <div>
              <label className="block font-semibold">What is it about?</label>
              <select className={input} value={kind} onChange={(e) => setKind(e.target.value)}>
                {KINDS.map(([v, label]) => (
                  <option key={v} value={v}>
                    {label}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block font-semibold">Your message</label>
              <textarea
                className={input + " h-36"}
                value={message}
                onChange={(e) => setMessage(e.target.value)}
                maxLength={2000}
                required
              />
              <p className="text-xs text-gray-500">{message.length} / 2000</p>
            </div>
            <div>
              <label className="block font-semibold">Your name (optional)</label>
              <input
                className={input}
                value={name}
                onChange={(e) => setName(e.target.value)}
                maxLength={100}
              />
            </div>
            <div>
              <label className="block font-semibold">Your email (optional, so we can reply)</label>
              <input
                type="email"
                className={input}
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                maxLength={200}
              />
            </div>

            <div
              aria-hidden="true"
              style={{ position: "absolute", left: "-9999px", height: 0, overflow: "hidden" }}
            >
              <label>Leave this empty</label>
              <input
                tabIndex={-1}
                autoComplete="off"
                value={trap}
                onChange={(e) => setTrap(e.target.value)}
              />
            </div>

            <p className="text-sm text-gray-600">
              We use your message and email only to answer you and to improve the platform.
              Please do not include passwords.
            </p>
            {error && <p className="text-red-600">{error}</p>}
            <button
              type="submit"
              disabled={busy}
              className="w-full rounded bg-blue-800 px-5 py-3 font-semibold text-white disabled:opacity-50"
            >
              {busy ? "Sending..." : "Send message"}
            </button>
          </form>
        )}

        {supportEmail && (
          <p className="mt-6 text-center text-gray-600">
            You can also write to{" "}
            <a href={`mailto:${supportEmail}`} className="text-blue-800 underline">
              {supportEmail}
            </a>
            .
          </p>
        )}
      </div>
    </main>
  );
}