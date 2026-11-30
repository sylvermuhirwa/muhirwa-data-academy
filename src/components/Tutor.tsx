"use client";

import { useState } from "react";
import { supabase } from "@/lib/supabase";

type Msg = { role: "user" | "model"; text: string };

export default function Tutor({ lessonId }: { lessonId: string }) {
  const [messages, setMessages] = useState<Msg[]>([]);
  const [input, setInput] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  async function send() {
    const text = input.trim();
    if (!text || busy) return;
    setError("");
    const next: Msg[] = [...messages, { role: "user", text }];
    setMessages(next);
    setInput("");
    setBusy(true);

    try {
      const { data: sess } = await supabase.auth.getSession();
      const token = sess.session?.access_token;
      if (!token) {
        setError("Please log in to use the tutor.");
        setBusy(false);
        return;
      }
      const res = await fetch("/api/tutor", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({ lessonId, messages: next }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error ?? "Something went wrong.");
      } else {
        setMessages([...next, { role: "model", text: data.reply }]);
      }
    } catch {
      setError("Could not reach the tutor. Check your connection and try again.");
    }
    setBusy(false);
  }

  return (
    <div className="mt-8 rounded-lg border bg-white p-4">
      <h3 className="text-lg font-semibold">AI Tutor</h3>
      <p className="mt-1 text-sm text-gray-500">
        Ask about this lesson. The tutor guides you step by step. Please don&apos;t
        type personal details such as phone numbers or passwords.
      </p>

      <div className="mt-4 space-y-3">
        {messages.map((m, i) => (
          <div
            key={i}
            className={
              "whitespace-pre-wrap rounded-lg p-3 " +
              (m.role === "user" ? "ml-8 bg-blue-100" : "mr-8 bg-gray-100")
            }
          >
            {m.text.replace(/\*\*/g, "").replace(/`/g, "")}
          </div>
        ))}
        {busy && <p className="text-sm text-gray-500">The tutor is thinking...</p>}
      </div>

      {error && <p className="mt-3 text-red-600">{error}</p>}

      <div className="mt-4 flex gap-2">
        <input
          value={input}
          onChange={(e) => setInput(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === "Enter") send();
          }}
          maxLength={1000}
          className="w-full rounded border p-2"
          placeholder="Ask a question about this lesson..."
        />
        <button
          type="button"
          onClick={send}
          disabled={busy}
          className="rounded bg-blue-800 px-4 py-2 font-semibold text-white disabled:opacity-50"
        >
          Ask
        </button>
      </div>
    </div>
  );
}