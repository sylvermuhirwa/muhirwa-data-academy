"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { supabase } from "@/lib/supabase";
import { SITE } from "@/lib/site";
import DemoButton from "@/components/DemoButton";

const FEATURES = [
  {
    title: "Real African datasets",
    text: "Practise on examples from fintech, agriculture and health, not made-up numbers.",
  },
  {
    title: "AI Tutor",
    text: "Ask questions about each lesson and get guided help, in plain language.",
  },
  {
    title: "Auto-graded quizzes",
    text: "Check your understanding after every lesson and see explanations right away.",
  },
  {
    title: "Datasets and notebooks",
    text: "Download the files used in each lesson and follow along on your own computer.",
  },
];

const STEPS = [
  {
    title: "Create a free account",
    text: "Sign up with your email and confirm it. It takes a minute.",
  },
  {
    title: "Enroll and learn module by module",
    text: "Watch the lessons, download the datasets and practise with exercises.",
  },
  {
    title: "Pass the exam to move on",
    text: "Each module ends with a final exam. Pass it to unlock the next module.",
  },
];

const AUDIENCE = [
  "Secondary school graduates preparing for university",
  "University students who want practical skills",
  "Early-career professionals changing or growing their career",
  "Small business owners who want to understand their own data",
];

type Who =
  | { state: "loading" }
  | { state: "guest" }
  | { state: "user"; name: string; isDemo: boolean };

export default function HomeTop() {
  const [who, setWho] = useState<Who>({ state: "loading" });

  useEffect(() => {
    async function load() {
      const { data } = await supabase.auth.getSession();
      const user = data.session?.user;
      if (!user) {
        setWho({ state: "guest" });
        return;
      }
      const isDemo = user.email === SITE.demoEmail;
      let name = "";
      if (!isDemo) {
        const { data: p } = await supabase
          .from("profiles")
          .select("first_name, full_name")
          .eq("user_id", user.id)
          .maybeSingle();
        name = String(p?.first_name ?? (p?.full_name ?? "").trim().split(/\s+/)[0] ?? "").trim(); name = name.charAt(0).toUpperCase() + name.slice(1);
      }
      setWho({
        state: "user",
        name,
        isDemo,
      });
    }
    load();
    const { data: sub } = supabase.auth.onAuthStateChange(() => {
      setTimeout(load, 0);
    });
    return () => sub.subscription.unsubscribe();
  }, []);

  if (who.state === "loading") {
    return <section className="min-h-[24rem]" />;
  }

  if (who.state === "user") {
    return (
      <section className="py-10 text-center sm:py-14">
        <h1 className="text-3xl font-bold sm:text-4xl">
          {who.isDemo ? "Welcome, Guest" : who.name ? `Welcome back, ${who.name}` : "Welcome back"}
        </h1>
        <p className="mx-auto mt-3 max-w-xl text-lg text-gray-600">
          {who.isDemo
            ? "You are previewing the platform as a guest. Only the first lesson is open, and nothing you do is saved."
            : "Pick up where you left off."}
        </p>
        <div className="mt-6 flex flex-wrap justify-center gap-3">
          <Link
            href={who.isDemo ? "/signup" : "/my-learning"}
            className="rounded bg-blue-800 px-6 py-3 font-semibold text-white"
          >
            {who.isDemo ? "Create an account" : "Continue learning"}
          </Link>
          <a
            href="#courses"
            className="rounded border border-blue-800 px-6 py-3 font-semibold text-blue-800"
          >
            Browse courses
          </a>
        </div>
      </section>
    );
  }

  return (
    <>
      <section className="py-10 text-center sm:py-16">
        <h1 className="text-3xl font-bold sm:text-5xl">
          Learn practical data analytics with real African datasets
        </h1>
        <p className="mx-auto mt-4 max-w-xl text-lg text-gray-600">
          Excel, SQL, Power BI and Python, taught with local examples and an AI
          tutor that guides you step by step.
        </p>
        <div className="mt-8 flex flex-wrap items-start justify-center gap-3">
          <DemoButton />
          <a
            href="#courses"
            className="rounded bg-blue-800 px-6 py-3 font-semibold text-white"
          >
            Browse courses
          </a>
        </div>
      </section>

      <section className="rounded-lg border bg-white p-6">
        <h2 className="text-2xl font-semibold">Our mission</h2>
        <p className="mt-3 text-gray-700">
          We want practical data skills to be within reach of students and young
          professionals across Africa. Our lessons use local examples and real
          African datasets, and an AI tutor helps you learn at your own pace,
          without handing you the answers.
        </p>
      </section>

      <section className="mt-6">
        <h2 className="text-2xl font-semibold">How it works</h2>
        <div className="mt-4 grid gap-4 sm:grid-cols-3">
          {STEPS.map((s, i) => (
            <div key={s.title} className="rounded-lg border bg-white p-5">
              <p className="text-sm font-semibold text-blue-800">Step {i + 1}</p>
              <h3 className="mt-1 font-semibold">{s.title}</h3>
              <p className="mt-1 text-gray-600">{s.text}</p>
            </div>
          ))}
        </div>
      </section>

      <section className="mt-6 grid gap-4 sm:grid-cols-2">
        {FEATURES.map((f) => (
          <div key={f.title} className="rounded-lg border bg-white p-5">
            <h2 className="font-semibold">{f.title}</h2>
            <p className="mt-1 text-gray-600">{f.text}</p>
          </div>
        ))}
      </section>

      <section className="mt-6 rounded-lg border bg-white p-6">
        <h2 className="text-2xl font-semibold">Who it is for</h2>
        <ul className="mt-3 list-disc space-y-1 pl-5 text-gray-700">
          {AUDIENCE.map((a) => (
            <li key={a}>{a}</li>
          ))}
        </ul>
      </section>
    </>
  );
}