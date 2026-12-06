"use client";

import { useState } from "react";
import { supabase } from "@/lib/supabase";

export default function ChangeEmail() {
  const [email, setEmail] = useState("");
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setMessage("");
    setError("");
    const next = email.trim().toLowerCase();
    if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(next)) {
      setError("Please enter a valid email address.");
      return;
    }
    setBusy(true);
    const { error: err } = await supabase.auth.updateUser(
      { email: next },
      { emailRedirectTo: `${window.location.origin}/profile` }
    );
    setBusy(false);
    if (err) {
      const m = err.message.toLowerCase();
      if (m.includes("already") || m.includes("registered")) {
        setError("That email address is already used by another account.");
      } else if (m.includes("rate") || m.includes("seconds")) {
        setError("Too many attempts. Please wait a few minutes and try again.");
      } else {
        setError("Could not start the change. Please try again.");
      }
      return;
    }
    setMessage(
      "We sent confirmation links. Open the email(s) and click the link to finish the change. Your current email keeps working until you confirm."
    );
    setEmail("");
  }

  return (
    <form onSubmit={submit} className="space-y-3 rounded-lg border bg-white p-6">
      <h2 className="text-lg font-semibold">Change your email</h2>
      <input
        type="email"
        value={email}
        onChange={(e) => setEmail(e.target.value)}
        className="w-full rounded border p-2"
        placeholder="new-address@example.com"
        maxLength={200}
        required
      />
      {error && <p className="text-red-600">{error}</p>}
      {message && <p className="text-green-700">{message}</p>}
      <button
        type="submit"
        disabled={busy}
        className="rounded bg-blue-800 px-5 py-3 font-semibold text-white disabled:opacity-50"
      >
        {busy ? "Sending..." : "Send confirmation"}
      </button>
    </form>
  );
}