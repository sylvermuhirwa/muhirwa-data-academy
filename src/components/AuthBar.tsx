"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { supabase } from "@/lib/supabase";
import { SITE } from "@/lib/site";
import { endSession } from "@/lib/session";

export default function AuthBar() {
  const [email, setEmail] = useState<string | null>(null);
  const [name, setName] = useState("");
  const [photo, setPhoto] = useState<string | null>(null);
  const [isInstructor, setIsInstructor] = useState(false);
  const [ready, setReady] = useState(false);
  const [open, setOpen] = useState(false);
  const [notice, setNotice] = useState<string | null>(null);
  const box = useRef<HTMLDivElement>(null);

  useEffect(() => {
    async function load() {
      const { data } = await supabase.auth.getSession();
      const user = data.session?.user ?? null;

      if (user) {
        const { error: userError } = await supabase.auth.getUser();
        const status = (userError as { status?: number } | null)?.status;
        if (userError && (status === 401 || status === 403 || status === 404)) {
          await endSession();
          return;
        }
      }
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
            .select("full_name, avatar_path")
            .eq("user_id", user.id)
            .maybeSingle(),
        ]);
        setIsInstructor(roleRes.data?.role === "instructor");
        setName(((profileRes.data?.full_name as string | null) ?? "").trim());
        const p = profileRes.data?.avatar_path as string | null | undefined;
        setPhoto(
          p ? supabase.storage.from("avatars").getPublicUrl(p).data.publicUrl : null
        );
      } else {
        setIsInstructor(false);
        setName("");
        setPhoto(null);
      }
      setReady(true);
    }

    load();
    const { data: sub } = supabase.auth.onAuthStateChange(() => {
      setTimeout(load, 0);
    });
    window.addEventListener("profile-updated", load);
    return () => {
      sub.subscription.unsubscribe();
      window.removeEventListener("profile-updated", load);
    };
  }, []);

  useEffect(() => {
    supabase
      .from("site_settings")
      .select("maintenance_on, maintenance_message")
      .eq("id", 1)
      .maybeSingle()
      .then(({ data }) => {
        setNotice(
          data?.maintenance_on
            ? (data.maintenance_message as string) ||
                "We are improving the platform. Some features may not work for a short time."
            : null
        );
      });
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

  const isDemo = email === SITE.demoEmail;
  const initial = (isDemo ? "G" : name || email || "?").charAt(0).toUpperCase();
  const item = "block rounded px-2 py-2 hover:bg-slate-50";

  return (
    <div>
      {notice && (
        <div className="mb-2 rounded border border-yellow-400 bg-yellow-50 p-3 text-sm text-yellow-900">
          <span className="font-semibold">Maintenance:</span> {notice}
        </div>
      )}
      <div className="flex items-center justify-between gap-3 py-2">
        <Link href="/" className="flex items-center" aria-label={SITE.name}>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src="/images/logo-header.png"
            alt={SITE.name}
            className="h-11 w-auto sm:h-12"
          />
        </Link>

        {!ready ? (
          <div className="h-10" />
        ) : email ? (
          <div className="relative flex items-center gap-4" ref={box}>
            <Link href="/contact" className="text-sm text-blue-800 underline">
              Help
            </Link>
            <button
              type="button"
              onClick={() => setOpen(!open)}
              aria-label="Open account menu"
              className="flex h-10 w-10 items-center justify-center overflow-hidden rounded-full bg-blue-800 font-semibold text-white"
            >
              {photo && !isDemo ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img src={photo} alt="" className="h-full w-full object-cover" />
              ) : (
                initial
              )}
            </button>

            {open && (
              <div className="absolute right-0 top-12 z-20 w-64 rounded-lg border bg-white p-3 shadow-lg">
                <p className="truncate font-semibold">
                  {isDemo ? "Guest preview" : name || "My account"}
                </p>
                <p className="truncate text-sm text-gray-600">
                  {isDemo ? "Sample account. Nothing is saved." : email}
                </p>
                <div className="mt-3 space-y-1 border-t pt-3 text-sm">
                  <Link
                    href={isDemo ? "/?guest=1#courses" : "/my-learning"}
                    onClick={() => setOpen(false)}
                    className={item}
                  >
                    {isDemo ? "Courses" : "My Learning"}
                  </Link>
                  {!isDemo && (
                    <Link
                      href="/profile"
                      onClick={() => setOpen(false)}
                      className={item}
                    >
                      My profile
                    </Link>
                  )}
                  {isInstructor && (
                    <Link
                      href="/instructor"
                      onClick={() => setOpen(false)}
                      className={item}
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
            <Link href="/contact" className="text-sm text-blue-800 underline">
              Help
            </Link>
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
    </div>
  );
}