"use client";

import { useEffect, useState } from "react";
import { supabase } from "@/lib/supabase";
import { SITE } from "@/lib/site";

export default function DemoButton() {
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");
  const [paused, setPaused] = useState(false);

  useEffect(() => {
    supabase
      .from("site_settings")
      .select("maintenance_on")
      .eq("id", 1)
      .maybeSingle()
      .then(({ data }) => setPaused(!!data?.maintenance_on));
  }, []);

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
        disabled={busy || paused}
        className="rounded bg-gray-900 px-6 py-3 font-semibold text-white disabled:opacity-50"
      >
        {paused ? "Guest preview paused" : busy ? "Opening..." : "Explore as a guest"}
      </button>
      <p className="mt-1 text-xs text-gray-500">
        {paused
          ? "We are doing maintenance. Please try again soon."
          : "Sample learner account. Nothing is saved."}
      </p>
      {message && <p className="mt-2 text-sm text-red-600">{message}</p>}
    </div>
  );
}