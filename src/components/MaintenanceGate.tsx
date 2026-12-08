"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { supabase } from "@/lib/supabase";
import AuthBar from "@/components/AuthBar";

export default function MaintenanceGate({
  children,
  allowStaff = false,
}: {
  children: React.ReactNode;
  allowStaff?: boolean;
}) {
  const [state, setState] = useState<"loading" | "open" | "blocked">("loading");
  const [message, setMessage] = useState("");
  const [staff, setStaff] = useState(false);
  const [staffError, setStaffError] = useState("");

  useEffect(() => {
    let cancelled = false;
    const staffFlag =
      allowStaff &&
      new URLSearchParams(window.location.search).get("staff") === "1";
    setStaff(staffFlag);

    async function check() {
      const { data } = await supabase
        .from("site_settings")
        .select("maintenance_on, maintenance_message")
        .eq("id", 1)
        .maybeSingle();
      if (cancelled) return;
      if (data?.maintenance_on) {
        setMessage(
          (data.maintenance_message as string) ||
            "We are improving the platform. Please try again soon."
        );
        setState(staffFlag ? "open" : "blocked");
      } else {
        setState("open");
      }
    }
    check();

    const { data: sub } = supabase.auth.onAuthStateChange((event, session) => {
      if (!staffFlag || event !== "SIGNED_IN" || !session?.user) return;
      const userId = session.user.id;
      setTimeout(async () => {
        const { data: s } = await supabase
          .from("site_settings")
          .select("maintenance_on")
          .eq("id", 1)
          .maybeSingle();
        if (!s?.maintenance_on) return;
        const { data: role } = await supabase
          .from("user_roles")
          .select("role")
          .eq("user_id", userId)
          .maybeSingle();
        if (role?.role !== "instructor") {
          await supabase.auth.signOut();
          setStaffError(
            "The platform is under maintenance. Only instructors can sign in right now."
          );
        }
      }, 0);
    });

    return () => {
      cancelled = true;
      sub.subscription.unsubscribe();
    };
  }, [allowStaff]);

  if (state === "loading") {
    return <main className="min-h-screen bg-slate-50 p-6 text-gray-500">Loading...</main>;
  }

  if (state === "blocked") {
    return (
      <main className="min-h-screen bg-slate-50 p-6 text-gray-900">
        <div className="mx-auto max-w-md">
          <AuthBar />
          <div className="mt-8 rounded-lg border border-yellow-400 bg-yellow-50 p-6">
            <h1 className="text-2xl font-bold">We will be right back</h1>
            <p className="mt-2 text-gray-800">{message}</p>
            <p className="mt-2 text-gray-700">
              Logging in and signing up are paused for a short time. Please try
              again soon.
            </p>
            <Link
              href="/"
              className="mt-4 inline-block rounded bg-blue-800 px-5 py-3 font-semibold text-white"
            >
              Back to home
            </Link>
            {allowStaff && (
              <p className="mt-6 text-sm text-gray-600">
                Instructor?{" "}
                <Link href="/login?staff=1" className="text-blue-800 underline">
                  Sign in here
                </Link>
              </p>
            )}
          </div>
        </div>
      </main>
    );
  }

  return (
    <>
      {staff && (
        <p className="bg-yellow-50 p-2 text-center text-sm text-yellow-900">
          Maintenance mode: only instructors can sign in.
        </p>
      )}
      {staffError && (
        <p className="bg-red-50 p-2 text-center text-sm text-red-700">{staffError}</p>
      )}
      {children}
    </>
  );
}