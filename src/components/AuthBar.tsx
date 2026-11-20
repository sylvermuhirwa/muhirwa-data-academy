"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { supabase } from "@/lib/supabase";

export default function AuthBar() {
  const [email, setEmail] = useState<string | null>(null);
  const [isInstructor, setIsInstructor] = useState(false);
  const [ready, setReady] = useState(false);

  useEffect(() => {
    async function load() {
      const { data } = await supabase.auth.getSession();
      const user = data.session?.user ?? null;
      setEmail(user?.email ?? null);

      if (user) {
        const { data: role } = await supabase
          .from("user_roles")
          .select("role")
          .eq("user_id", user.id)
          .maybeSingle();
        setIsInstructor(role?.role === "instructor");
      } else {
        setIsInstructor(false);
      }
      setReady(true);
    }

    load();
    const { data: sub } = supabase.auth.onAuthStateChange(() => {
      setTimeout(load, 0);
    });
    return () => sub.subscription.unsubscribe();
  }, []);

  async function handleLogout() {
    await supabase.auth.signOut();
  }

  if (!ready) return <div className="h-8" />;

  return (
    <div className="flex flex-wrap items-center justify-end gap-3 text-sm">
      {email ? (
        <>
          <Link href="/my-learning" className="font-semibold text-amber-700 underline">
            My Learning
          </Link>
          {isInstructor && (
            <Link href="/instructor" className="font-semibold text-amber-700 underline">
              Instructor Dashboard
            </Link>
          )}
          <span className="text-gray-600">{email}</span>
          <button
            type="button"
            onClick={handleLogout}
            className="rounded border border-amber-600 px-3 py-1 font-semibold text-amber-700"
          >
            Log out
          </button>
        </>
      ) : (
        <Link
          href="/login"
          className="rounded bg-amber-600 px-3 py-1 font-semibold text-white"
        >
          Log in
        </Link>
      )}
    </div>
  );
}