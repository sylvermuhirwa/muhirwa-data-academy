"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { supabase } from "@/lib/supabase";
import DemoButton from "@/components/DemoButton";

export default function LoginPage() {
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [show, setShow] = useState(false);
  const [message, setMessage] = useState("");
  const [notConfirmed, setNotConfirmed] = useState(false);
  const [info, setInfo] = useState("");
  const [busy, setBusy] = useState(false);
  const [next, setNext] = useState("");

  useEffect(() => {
    const n = new URLSearchParams(window.location.search).get("next");
    if (n && n.startsWith("/") && !n.startsWith("//")) setNext(n);
    if (new URLSearchParams(window.location.search).get("expired") === "1") setInfo("Your session ended for your security. Please log in again.");
  }, []);

  async function handleLogin(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    setMessage("");
    setInfo("");
    setNotConfirmed(false);
    const { error } = await supabase.auth.signInWithPassword({
      email: email.trim(),
      password,
    });
    setBusy(false);
    if (error) {
      if (error.message.toLowerCase().includes("not confirmed")) {
        setNotConfirmed(true);
        setMessage(
          "Please confirm your email first. Check your inbox for the confirmation link."
        );
      } else {
        setMessage(error.message);
      }
    } else {
      router.push(next || "/");
    }
  }

  async function resend() {
    setInfo("");
    const { error } = await supabase.auth.resend({
      type: "signup",
      email: email.trim(),
      options: { emailRedirectTo: `${window.location.origin}/my-learning` },
    });
    if (error) setMessage(error.message);
    else setInfo("Confirmation email sent. Please wait a minute before asking again.");
  }

  return (
    <main className="min-h-screen bg-slate-50 p-6 text-gray-900">
      <div className="mx-auto max-w-md">
        <Link href="/" className="text-blue-800 underline">
          ← Home
        </Link>
        <h1 className="mt-4 text-3xl font-bold">Log in</h1>

        <div className="mt-4">
          <DemoButton />
        </div>

        <form
          onSubmit={handleLogin}
          className="mt-6 space-y-4 rounded-lg border bg-white p-6"
        >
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

          <div>
            <label className="block font-semibold">Password</label>
            <div className="mt-1 flex gap-2">
              <input
                type={show ? "text" : "password"}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className="w-full rounded border p-2"
                required
              />
              <button
                type="button"
                onClick={() => setShow(!show)}
                className="rounded border px-3 text-sm"
              >
                {show ? "Hide" : "Show"}
              </button>
            </div>
          </div>

          {message && <p className="text-red-600">{message}</p>}
          <p className="text-sm">
            <Link href="/forgot-password" className="text-blue-800 underline">
              Forgot your password?
            </Link>
          </p>
          {info && <p className="text-green-700">{info}</p>}
          {notConfirmed && (
            <button
              type="button"
              onClick={resend}
              className="text-blue-800 underline"
            >
              Resend confirmation email
            </button>
          )}

          <button
            type="submit"
            disabled={busy}
            className="w-full rounded bg-blue-800 px-5 py-3 font-semibold text-white disabled:opacity-50"
          >
            {busy ? "Logging in..." : "Log in"}
          </button>
        </form>

        <p className="mt-4 text-center text-gray-600">
          New here?{" "}
          <Link
            href={`/signup${next ? `?next=${encodeURIComponent(next)}` : ""}`}
            className="text-blue-800 underline"
          >
            Create an account
          </Link>
        </p>
      </div>
    </main>
  );
}