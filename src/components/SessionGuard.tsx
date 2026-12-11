"use client";

import { useEffect } from "react";
import { supabase } from "@/lib/supabase";
import { endSession } from "@/lib/session";

const KEY = "mda_last_active";
const IDLE_MS = 24 * 60 * 60 * 1000;

export default function SessionGuard() {
  useEffect(() => {
    let signedIn = false;
    let lastWrite = 0;

    function stamp() {
      lastWrite = Date.now();
      try {
        localStorage.setItem(KEY, String(lastWrite));
      } catch {
        /* ignore */
      }
    }

    function touch() {
      if (signedIn && Date.now() - lastWrite > 60_000) stamp();
    }

    async function check(markActive: boolean) {
      const { data } = await supabase.auth.getSession();
      if (!data.session) {
        signedIn = false;
        return;
      }
      signedIn = true;
      let last = 0;
      try {
        last = Number(localStorage.getItem(KEY) || 0);
      } catch {
        /* ignore */
      }
      if (!last) {
        stamp();
        return;
      }
      if (Date.now() - last > IDLE_MS) {
        signedIn = false;
        await endSession();
        return;
      }
      if (markActive) touch();
    }

    check(true);

    const { data: sub } = supabase.auth.onAuthStateChange((event, session) => {
      if (event === "SIGNED_OUT") {
        signedIn = false;
        try {
          localStorage.removeItem(KEY);
        } catch {
          /* ignore */
        }
        return;
      }
      if (event === "SIGNED_IN" && session?.user) {
        const at = session.user.last_sign_in_at
          ? new Date(session.user.last_sign_in_at).getTime()
          : 0;
        if (Date.now() - at < 5 * 60 * 1000) {
          signedIn = true;
          stamp();
        } else {
          setTimeout(() => check(false), 0);
        }
      }
    });

    const events = ["click", "keydown", "touchstart", "scroll", "mousemove"];
    events.forEach((e) => window.addEventListener(e, touch, { passive: true }));
    const onVisible = () => {
      if (document.visibilityState === "visible") check(true);
    };
    document.addEventListener("visibilitychange", onVisible);
    const timer = setInterval(() => check(false), 5 * 60 * 1000);

    return () => {
      sub.subscription.unsubscribe();
      events.forEach((e) => window.removeEventListener(e, touch));
      document.removeEventListener("visibilitychange", onVisible);
      clearInterval(timer);
    };
  }, []);

  return null;
}