"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { supabase } from "@/lib/supabase";
import { SITE } from "@/lib/site";

export default function DemoButton() {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");

  async function startDemo() {
    setBusy(true);
    setMessage("");
    const { error } = await supabase.auth.signInWithPassword({
      email: SITE.demoEmail,
      password: SITE.demoPassword,
    });
    setBusy(false);
    if (error) {
      setMessage("The guest preview is not available right now. Please try again later.");
    } else {
      window.location.assign("/?guest=1#courses");
    }
  }

  return (
    <div className="text-center">
      <button
        type="button"
        onClick={startDemo}
        disabled={busy}
        className="rounded bg-gray-900 px-6 py-3 font-semibold text-white disabled:opacity-50"
      >
        {busy ? "Opening..." : "Explore as a guest"}
      </button>
      <p className="mt-1 text-xs text-gray-500">
        Sample learner account. Nothing is saved.
      </p>
      {message && <p className="mt-2 text-sm text-red-600">{message}</p>}
    </div>
  );
}