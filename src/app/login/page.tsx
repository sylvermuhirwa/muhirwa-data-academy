"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { supabase } from "@/lib/supabase";

export default function LoginPage() {
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [message, setMessage] = useState("");
  const [busy, setBusy] = useState(false);

  async function handleLogin() {
    setBusy(true);
    setMessage("");
    const { error } = await supabase.auth.signInWithPassword({ email, password });
    setBusy(false);
    if (error) {
      setMessage(error.message);
    } else {
      router.push("/");
    }
  }

  async function handleSignup() {
    setBusy(true);
    setMessage("");
    const { error } = await supabase.auth.signUp({ email, password });
    setBusy(false);
    if (error) {
      setMessage(error.message);
    } else {
      router.push("/");
    }
  }

  return (
    <main className="min-h-screen bg-amber-50 p-6 text-gray-900">
      <div className="mx-auto max-w-md">
        <Link href="/" className="text-amber-700 underline">
          ← Home
        </Link>
        <h1 className="mt-4 text-3xl font-bold">Log in or sign up</h1>

        <div className="mt-6 space-y-4 rounded-lg border bg-white p-6">
          <div>
            <label className="block font-semibold">Email</label>
            <input
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className="mt-1 w-full rounded border p-2"
              placeholder="you@example.com"
            />
          </div>

          <div>
            <label className="block font-semibold">Password</label>
            <input
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              className="mt-1 w-full rounded border p-2"
              placeholder="At least 6 characters"
            />
          </div>

          {message && <p className="text-red-600">{message}</p>}

          <div className="flex gap-3">
            <button
              type="button"
              onClick={handleLogin}
              disabled={busy}
              className="rounded bg-amber-600 px-5 py-3 font-semibold text-white disabled:opacity-50"
            >
              Log in
            </button>
            <button
              type="button"
              onClick={handleSignup}
              disabled={busy}
              className="rounded border border-amber-600 px-5 py-3 font-semibold text-amber-700 disabled:opacity-50"
            >
              Sign up
            </button>
          </div>
        </div>
      </div>
    </main>
  );
}