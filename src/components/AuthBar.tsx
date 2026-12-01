"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { supabase } from "@/lib/supabase";
import { SITE } from "@/lib/site";

export default function AuthBar() {
  const [email, setEmail] = useState<string | null>(null);
  const [name, setName] = useState("");
  const [isInstructor, setIsInstructor] = useState(false);
  const [ready, setReady] = useState(false);
  const [open, setOpen] = useState(false);
  const box = useRef<HTMLDivElement>(null);

  useEffect(() => {
    async function load() {
      const { data } = await supabase.auth.getSession();
      const user = data.session?.user ?? null;
      setEmail(user?.email ?? null);

      if (user) {
        const [roleRes, profileRes] = await Promise.all([
          supabase
            .from("user_roles")
            .select("role")
            .eq("user_id", user.id)
            .maybeSingle(),
          supabase
            .from("profiles")
            .select("full_name")
            .eq("user_id", user.id)
            .maybeSingle(),
        ]);
        setIsInstructor(roleRes.data?.role === "instructor");
        setName((profileRes.data?.full_name ?? "").trim());
      } else {
        setIsInstructor(false);
        setName("");
      }
      setReady(true);
    }

    load();
    const { data: sub } = supabase.auth.onAuthStateChange(() => {
      setTimeout(load, 0);
    });
    return () => sub.subscription.unsubscribe();
  }, []);

  useEffect(() => {
    function onDown(e: MouseEvent) {
      if (box.current && !box.current.contains(e.target as Node)) {
        setOpen(false);
      }
    }
    document.addEventListener("mousedown", onDown);
    return () => document.removeEventListener("mousedown", onDown);
  }, []);

  async function handleLogout() {
    await supabase.auth.signOut();
    window.location.assign("/");
  }

  const initial = (email === SITE.demoEmail ? "Guest" : name || email || "?").charAt(0).toUpperCase();
  const isDemo = email === SITE.demoEmail;

  return (
    <div className="flex items-center justify-between gap-3 py-2">
      <Link href="/" className="font-bold text-gray-900">
        {SITE.name}
      </Link>

      {!ready ? (
        <div className="h-10" />
      ) : email ? (
        <div className="relative flex items-center gap-4" ref={box}>
          <Link href="/contact" className="text-sm text-blue-800 underline">Help</Link>
          <button
            type="button"
            onClick={() => setOpen(!open)}
            aria-label="Open account menu"
            className="flex h-10 w-10 items-center justify-center rounded-full bg-blue-800 font-semibold text-white"
          >
            {initial}
          </button>

          {open && (
            <div className="absolute right-0 z-20 mt-2 w-64 rounded-lg border bg-white p-3 shadow-lg">
              <p className="truncate font-semibold">
                {isDemo ? "Guest preview" : name || "My account"}
              </p>
              <p className="truncate text-sm text-gray-600">{isDemo ? "Sample account. Nothing is saved." : email}</p>
              <div className="mt-3 space-y-1 border-t pt-3 text-sm">
                <Link
                  href={isDemo ? "/?guest=1#courses" : "/my-learning"}
                  onClick={() => setOpen(false)}
                  className="block rounded px-2 py-2 hover:bg-slate-50"
                >
                  {isDemo ? "Courses" : "My Learning"}
                </Link>
                {isInstructor && (
                  <Link
                    href="/instructor"
                    onClick={() => setOpen(false)}
                    className="block rounded px-2 py-2 hover:bg-slate-50"
                  >
                    Instructor Dashboard
                  </Link>
                )}
                <button
                  type="button"
                  onClick={handleLogout}
                  className="block w-full rounded px-2 py-2 text-left text-red-700 hover:bg-red-50"
                >
                  Log out
                </button>
              </div>
            </div>
          )}
        </div>
      ) : (
        <div className="flex items-center gap-3">
          <Link href="/contact" className="text-sm text-blue-800 underline">Help</Link>
          <Link
            href="/login"
            className="rounded border border-blue-800 px-4 py-2 text-sm font-semibold text-blue-800"
          >
            Log in
          </Link>
          <Link
            href="/signup"
            className="rounded bg-blue-800 px-4 py-2 text-sm font-semibold text-white"
          >
            Sign up
          </Link>
        </div>
      )}
    </div>
  );
}