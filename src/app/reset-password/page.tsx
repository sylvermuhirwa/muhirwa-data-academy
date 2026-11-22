"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { supabase } from "@/lib/supabase";

export default function ResetPasswordPage() {
  const [ready, setReady] = useState(false);
  const [checked, setChecked] = useState(false);
  const [password, setPassword] = useState("");
  const [confirm, setConfirm] = useState("");
  const [show, setShow] = useState(false);
  const [message, setMessage] = useState("");
  const [done, setDone] = useState(false);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    const { data: sub } = supabase.auth.onAuthStateChange((event) => {
      if (event === "PASSWORD_RECOVERY" || event === "SIGNED_IN") {
        setReady(true);
        setChecked(true);
      }
    });
    supabase.auth.getSession().then(({ data }) => {
      if (data.session) setReady(true);
    });
    const timer = setTimeout(() => setChecked(true), 3000);
    return () => {
      sub.subscription.unsubscribe();
      clearTimeout(timer);
    };
  }, []);

  const rules = [
    { label: "At least 8 characters", ok: password.length >= 8 },
    { label: "A capital letter", ok: /[A-Z]/.test(password) },
    { label: "A small letter", ok: /[a-z]/.test(password) },
    { label: "A number", ok: /[0-9]/.test(password) },
    { label: "A special character, for example ! @ # $", ok: /[^A-Za-z0-9]/.test(password) },
  ];
  const passwordOk = rules.every((r) => r.ok);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setMessage("");
    if (!passwordOk) {
      setMessage("Please complete every point in the password checklist.");
      return;
    }
    if (password !== confirm) {
      setMessage("The two passwords do not match.");
      return;
    }
    setBusy(true);
    const { error } = await supabase.auth.updateUser({ password });
    setBusy(false);
    if (error) {
      const m = error.message.toLowerCase();
      if (m.includes("same")) {
        setMessage("Please choose a password different from your old one.");
      } else if (m.includes("password")) {
        setMessage("Please choose a stronger password.");
      } else {
        setMessage("Something went wrong. Please request a new link and try again.");
      }
      return;
    }
    await supabase.auth.signOut();
    setDone(true);
  }

  return (
    <main className="min-h-screen bg-amber-50 p-6 text-gray-900">
      <div className="mx-auto max-w-md">
        <h1 className="mt-4 text-3xl font-bold">Set a new password</h1>

        {done && (
          <div className="mt-6 rounded-lg border bg-white p-6">
            <p className="font-semibold text-green-700">✓ Your password was changed.</p>
            <Link
              href="/login"
              className="mt-4 inline-block rounded bg-amber-600 px-5 py-3 font-semibold text-white"
            >
              Log in
            </Link>
          </div>
        )}

        {!done && !ready && !checked && (
          <p className="mt-6 text-gray-500">Checking your link...</p>
        )}

        {!done && !ready && checked && (
          <div className="mt-6 rounded-lg border bg-white p-6">
            <p className="text-gray-700">
              This link is not valid or has expired. Please request a new one.
            </p>
            <Link
              href="/forgot-password"
              className="mt-4 inline-block text-amber-700 underline"
            >
              Request a new link
            </Link>
          </div>
        )}

        {!done && ready && (
          <form
            onSubmit={handleSubmit}
            className="mt-6 space-y-4 rounded-lg border bg-white p-6"
          >
            <div>
              <label className="block font-semibold">New password</label>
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
              <ul className="mt-2 space-y-1 text-sm">
                {rules.map((r) => (
                  <li
                    key={r.label}
                    className={r.ok ? "text-green-700" : "text-gray-500"}
                  >
                    {r.ok ? "✓" : "○"} {r.label}
                  </li>
                ))}
              </ul>
            </div>

            <div>
              <label className="block font-semibold">Confirm new password</label>
              <input
                type={show ? "text" : "password"}
                value={confirm}
                onChange={(e) => setConfirm(e.target.value)}
                className="mt-1 w-full rounded border p-2"
                required
              />
            </div>

            {message && <p className="text-red-600">{message}</p>}

            <button
              type="submit"
              disabled={busy}
              className="w-full rounded bg-amber-600 px-5 py-3 font-semibold text-white disabled:opacity-50"
            >
              {busy ? "Saving..." : "Save new password"}
            </button>
          </form>
        )}
      </div>
    </main>
  );
}