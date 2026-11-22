"use client";

import { useState } from "react";
import Link from "next/link";
import { supabase } from "@/lib/supabase";

export default function ForgotPasswordPage() {
  const [email, setEmail] = useState("");
  const [message, setMessage] = useState("");
  const [sent, setSent] = useState(false);
  const [busy, setBusy] = useState(false);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setMessage("");
    setBusy(true);
    const { error } = await supabase.auth.resetPasswordForEmail(email.trim(), {
      redirectTo: `${window.location.origin}/reset-password`,
    });
    setBusy(false);

    if (error) {
      const m = error.message.toLowerCase();
      if (m.includes("rate limit") || m.includes("too many") || m.includes("seconds")) {
        setMessage("Too many requests. Please wait a few minutes and try again.");
      } else if (m.includes("fetch") || m.includes("network")) {
        setMessage("Could not connect. Please check your internet and try again.");
      } else {
        setMessage("Something went wrong. Please try again.");
      }
      return;
    }
    setSent(true);
  }

  return (
    <main className="min-h-screen bg-amber-50 p-6 text-gray-900">
      <div className="mx-auto max-w-md">
        <Link href="/login" className="text-amber-700 underline">
          ← Back to log in
        </Link>
        <h1 className="mt-4 text-3xl font-bold">Forgot your password?</h1>

        {sent ? (
          <div className="mt-6 rounded-lg border bg-white p-6">
            <p className="font-semibold">Check your email</p>
            <p className="mt-2 text-gray-600">
              If an account exists for <strong>{email.trim()}</strong>, we sent a
              link to set a new password. If you do not see it, check your spam
              folder. The link works for a limited time.
            </p>
          </div>
        ) : (
          <form
            onSubmit={handleSubmit}
            className="mt-6 space-y-4 rounded-lg border bg-white p-6"
          >
            <p className="text-gray-600">
              Enter the email you used to sign up and we will send you a link.
            </p>
            <div>
              <label className="block font-semibold">Email</label>
              <input
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className="mt-1 w-full rounded border p-2"
                placeholder="you@example.com"
                required
              />
            </div>
            {message && <p className="text-red-600">{message}</p>}
            <button
              type="submit"
              disabled={busy}
              className="w-full rounded bg-amber-600 px-5 py-3 font-semibold text-white disabled:opacity-50"
            >
              {busy ? "Sending..." : "Send reset link"}
            </button>
          </form>
        )}
      </div>
    </main>
  );
}