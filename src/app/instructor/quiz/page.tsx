"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { supabase } from "@/lib/supabase";

type CourseRow = { id: string; title: string };
type LessonRow = { id: string; title: string };
type QuestionRow = { id: string; position: number; question: string };

const LETTERS = ["A", "B", "C", "D"];

export default function QuizEditorPage() {
  const [status, setStatus] = useState<"loading" | "denied" | "ok">("loading");
  const [courses, setCourses] = useState<CourseRow[]>([]);
  const [lessons, setLessons] = useState<LessonRow[]>([]);
  const [questions, setQuestions] = useState<QuestionRow[]>([]);
  const [courseId, setCourseId] = useState("");
  const [lessonId, setLessonId] = useState("");

  const [question, setQuestion] = useState("");
  const [options, setOptions] = useState(["", "", "", ""]);
  const [correct, setCorrect] = useState(0);
  const [explanation, setExplanation] = useState("");
  const [message, setMessage] = useState("");
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    async function check() {
      const { data } = await supabase.auth.getSession();
      const user = data.session?.user;
      if (!user) {
        setStatus("denied");
        return;
      }
      const { data: role } = await supabase
        .from("user_roles")
        .select("role")
        .eq("user_id", user.id)
        .maybeSingle();
      if (role?.role !== "instructor") {
        setStatus("denied");
        return;
      }
      setStatus("ok");
      const { data: c } = await supabase
        .from("courses")
        .select("id, title")
        .order("created_at");
      const list = c ?? [];
      setCourses(list);
      setCourseId(list[0]?.id ?? "");
    }
    check();
  }, []);

  useEffect(() => {
    async function loadLessons() {
      if (!courseId) {
        setLessons([]);
        setLessonId("");
        return;
      }
      const { data } = await supabase
        .from("lessons")
        .select("id, title")
        .eq("course_id", courseId)
        .order("position");
      const list = data ?? [];
      setLessons(list);
      setLessonId(list[0]?.id ?? "");
    }
    loadLessons();
  }, [courseId]);

  async function loadQuestions(id: string) {
    if (!id) {
      setQuestions([]);
      return;
    }
    const { data } = await supabase
      .from("quiz_questions")
      .select("id, position, question")
      .eq("lesson_id", id)
      .order("position");
    setQuestions(data ?? []);
  }

  useEffect(() => {
    loadQuestions(lessonId);
  }, [lessonId]);

  async function saveQuestion() {
    setMessage("");
    if (!lessonId) {
      setMessage("Please choose a lesson first.");
      return;
    }
    if (!question.trim()) {
      setMessage("Please type the question.");
      return;
    }
    const entries = options
      .map((text, i) => ({ i, text: text.trim() }))
      .filter((e) => e.text !== "");
    if (entries.length < 2) {
      setMessage("Please fill in at least two options.");
      return;
    }
    const correctIndex = entries.findIndex((e) => e.i === correct);
    if (correctIndex === -1) {
      setMessage("The correct answer must be one of the filled options.");
      return;
    }

    setSaving(true);
    const { data: created, error } = await supabase
      .from("quiz_questions")
      .insert({
        lesson_id: lessonId,
        position: questions.length + 1,
        question: question.trim(),
        options: entries.map((e) => e.text),
      })
      .select("id")
      .single();

    if (error || !created) {
      setSaving(false);
      setMessage("Error: " + (error?.message ?? "could not save"));
      return;
    }

    const { error: answerError } = await supabase.from("quiz_answers").insert({
      question_id: created.id,
      correct_index: correctIndex,
      explanation: explanation.trim() || null,
    });

    if (answerError) {
      await supabase.from("quiz_questions").delete().eq("id", created.id);
      setSaving(false);
      setMessage("Error saving the answer: " + answerError.message);
      return;
    }

    setSaving(false);
    setMessage("Question saved.");
    setQuestion("");
    setOptions(["", "", "", ""]);
    setCorrect(0);
    setExplanation("");
    loadQuestions(lessonId);
  }

  async function deleteQuestion(id: string) {
    if (!window.confirm("Delete this question?")) return;
    await supabase.from("quiz_questions").delete().eq("id", id);
    loadQuestions(lessonId);
  }

  if (status === "loading") {
    return <main className="p-6 text-gray-600">Checking access...</main>;
  }

  if (status === "denied") {
    return (
      <main className="min-h-screen bg-slate-50 p-6 text-gray-900">
        <div className="mx-auto max-w-2xl">
          <h1 className="text-2xl font-bold">Access denied</h1>
          <p className="mt-2 text-gray-600">
            This page is only for instructors. Please log in with an instructor
            account.
          </p>
          <Link href="/login" className="mt-4 inline-block text-amber-700 underline">
            Go to login
          </Link>
        </div>
      </main>
    );
  }

  const input = "mt-1 w-full rounded border p-2";

  return (
    <main className="min-h-screen bg-slate-50 p-6 text-gray-900">
      <div className="mx-auto max-w-2xl">
        <Link href="/instructor" className="text-amber-700 underline">
          ← Instructor Dashboard
        </Link>
        <h1 className="mt-4 text-3xl font-bold">Quiz questions</h1>
        <p className="mt-2 text-gray-600">
          Add 3 to 5 multiple-choice questions to a lesson.
        </p>

        <div className="mt-6 space-y-4 rounded-lg border bg-white p-6">
          <div>
            <label className="block font-semibold">Course</label>
            <select
              value={courseId}
              onChange={(e) => setCourseId(e.target.value)}
              className={input}
            >
              {courses.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.title}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label className="block font-semibold">Lesson</label>
            <select
              value={lessonId}
              onChange={(e) => setLessonId(e.target.value)}
              className={input}
            >
              {lessons.map((l) => (
                <option key={l.id} value={l.id}>
                  {l.title}
                </option>
              ))}
            </select>
          </div>
        </div>

        <h2 className="mt-8 text-xl font-semibold">
          Questions in this lesson ({questions.length})
        </h2>
        <div className="mt-3 space-y-2">
          {questions.length === 0 && (
            <p className="text-gray-500">No questions yet.</p>
          )}
          {questions.map((q) => (
            <div
              key={q.id}
              className="flex items-start justify-between gap-3 rounded-lg border bg-white p-3"
            >
              <span>
                <span className="font-semibold">{q.position}.</span> {q.question}
              </span>
              <button
                type="button"
                onClick={() => deleteQuestion(q.id)}
                className="shrink-0 text-sm text-red-600 underline"
              >
                Delete
              </button>
            </div>
          ))}
        </div>

        <h2 className="mt-8 text-xl font-semibold">Add a question</h2>
        <div className="mt-3 space-y-4 rounded-lg border bg-white p-6">
          <div>
            <label className="block font-semibold">Question</label>
            <textarea
              value={question}
              onChange={(e) => setQuestion(e.target.value)}
              className={input + " h-24"}
              placeholder="Which Excel function adds up a column of sales?"
            />
          </div>

          {LETTERS.map((letter, i) => (
            <div key={letter}>
              <label className="block font-semibold">
                Option {letter}
                {i >= 2 ? " (optional)" : ""}
              </label>
              <input
                value={options[i]}
                onChange={(e) => {
                  const next = [...options];
                  next[i] = e.target.value;
                  setOptions(next);
                }}
                className={input}
              />
            </div>
          ))}

          <div>
            <label className="block font-semibold">Correct answer</label>
            <select
              value={correct}
              onChange={(e) => setCorrect(parseInt(e.target.value))}
              className={input}
            >
              {LETTERS.map((letter, i) => (
                <option key={letter} value={i}>
                  Option {letter}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="block font-semibold">
              Explanation shown after answering (optional)
            </label>
            <textarea
              value={explanation}
              onChange={(e) => setExplanation(e.target.value)}
              className={input + " h-20"}
            />
          </div>

          {message && <p className="text-amber-800">{message}</p>}

          <button
            type="button"
            onClick={saveQuestion}
            disabled={saving}
            className="rounded bg-amber-600 px-5 py-3 font-semibold text-white disabled:opacity-50"
          >
            {saving ? "Saving..." : "Save question"}
          </button>
        </div>
      </div>
    </main>
  );
}