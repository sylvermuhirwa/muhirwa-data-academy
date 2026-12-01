"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { supabase } from "@/lib/supabase";

type CourseRow = { id: string; title: string };
type ModuleRow = { id: string; title: string; position: number };
type LessonRow = {
  id: string;
  module_id: string | null;
  title: string;
  item_type: string;
  position: number;
  is_published: boolean;
};
type QuestionRow = { id: string; position: number; question: string };

const LETTERS = ["A", "B", "C", "D"];

export default function QuizEditorPage() {
  const [status, setStatus] = useState<"loading" | "denied" | "ok">("loading");
  const [courses, setCourses] = useState<CourseRow[]>([]);
  const [courseId, setCourseId] = useState("");
  const [modules, setModules] = useState<ModuleRow[]>([]);
  const [moduleId, setModuleId] = useState("");
  const [lessons, setLessons] = useState<LessonRow[]>([]);
  const [mode, setMode] = useState<"exercise" | "exam">("exercise");
  const [exLessonId, setExLessonId] = useState("");
  const [questions, setQuestions] = useState<QuestionRow[]>([]);

  const [editId, setEditId] = useState("");
  const [question, setQuestion] = useState("");
  const [options, setOptions] = useState(["", "", "", ""]);
  const [correct, setCorrect] = useState(0);
  const [explanation, setExplanation] = useState("");
  const [notice, setNotice] = useState("");
  const [saving, setSaving] = useState(false);

  const moduleLessons = lessons.filter((l) => l.module_id === moduleId);
  const exerciseLessons = moduleLessons.filter((l) => l.item_type !== "exam");
  const examLesson = moduleLessons.find((l) => l.item_type === "exam");
  const targetId = mode === "exam" ? (examLesson?.id ?? "") : exLessonId;
  const targetTitle =
    mode === "exam"
      ? (examLesson?.title ?? "")
      : (exerciseLessons.find((l) => l.id === exLessonId)?.title ?? "");

  async function loadCourseData(id: string) {
    if (!id) {
      setModules([]);
      setLessons([]);
      setModuleId("");
      return;
    }
    const [m, l] = await Promise.all([
      supabase
        .from("modules")
        .select("id, title, position")
        .eq("course_id", id)
        .order("position"),
      supabase
        .from("lessons")
        .select("id, module_id, title, item_type, position, is_published")
        .eq("course_id", id)
        .order("position"),
    ]);
    const mods = (m.data ?? []) as ModuleRow[];
    setModules(mods);
    setLessons((l.data ?? []) as LessonRow[]);
    setModuleId((prev) =>
      mods.some((x) => x.id === prev) ? prev : (mods[0]?.id ?? "")
    );
  }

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
    setQuestions((data ?? []) as QuestionRow[]);
  }

  function resetForm() {
    setEditId("");
    setQuestion("");
    setOptions(["", "", "", ""]);
    setCorrect(0);
    setExplanation("");
  }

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
      const list = (c ?? []) as CourseRow[];
      setCourses(list);
      setCourseId(list[0]?.id ?? "");
    }
    check();
  }, []);

  useEffect(() => {
    loadCourseData(courseId);
  }, [courseId]);

  useEffect(() => {
    const own = lessons.filter(
      (l) => l.module_id === moduleId && l.item_type !== "exam"
    );
    setExLessonId((prev) =>
      own.some((l) => l.id === prev) ? prev : (own[0]?.id ?? "")
    );
  }, [moduleId, lessons]);

  useEffect(() => {
    resetForm();
    loadQuestions(targetId);
  }, [targetId]);

  async function createExam() {
    setNotice("");
    const mod = modules.find((m) => m.id === moduleId);
    if (!mod) return;
    const nextPos = Math.max(0, ...moduleLessons.map((l) => l.position)) + 1;
    const { error } = await supabase.from("lessons").insert({
      course_id: courseId,
      module_id: moduleId,
      item_type: "exam",
      title: `Final exam: ${mod.title}`,
      position: nextPos,
      is_published: false,
    });
    if (error) {
      setNotice("Error: " + error.message);
      return;
    }
    setNotice("Exam created as a draft. Add questions, then publish it.");
    await loadCourseData(courseId);
  }

  async function toggleExam() {
    setNotice("");
    if (!examLesson) return;
    if (!examLesson.is_published) {
      if (questions.length < 1) {
        setNotice("Add at least one question before publishing the exam.");
        return;
      }
      if (
        !window.confirm(
          "Publish this exam? Learners will have to pass it (70%, 3 attempts) to open the next module."
        )
      )
        return;
    }
    const { error } = await supabase
      .from("lessons")
      .update({ is_published: !examLesson.is_published })
      .eq("id", examLesson.id);
    if (error) {
      setNotice("Error: " + error.message);
      return;
    }
    setNotice(examLesson.is_published ? "Exam unpublished." : "Exam published.");
    await loadCourseData(courseId);
  }

  async function saveQuestion() {
    setNotice("");
    if (!targetId) {
      setNotice(
        mode === "exam"
          ? "This module has no exam yet. Create it first."
          : "Choose a lesson first."
      );
      return;
    }
    if (!question.trim()) {
      setNotice("Please type the question.");
      return;
    }
    const entries = options
      .map((text, i) => ({ i, text: text.trim() }))
      .filter((e) => e.text !== "");
    if (entries.length < 2) {
      setNotice("Please fill in at least two options.");
      return;
    }
    const correctIndex = entries.findIndex((e) => e.i === correct);
    if (correctIndex === -1) {
      setNotice("The correct answer must be one of the filled options.");
      return;
    }

    setSaving(true);
    let qid = editId;
    if (editId) {
      const u = await supabase
        .from("quiz_questions")
        .update({
          question: question.trim(),
          options: entries.map((e) => e.text),
        })
        .eq("id", editId);
      if (u.error) {
        setSaving(false);
        setNotice("Error: " + u.error.message);
        return;
      }
    } else {
      const nextPos = Math.max(0, ...questions.map((q) => q.position)) + 1;
      const ins = await supabase
        .from("quiz_questions")
        .insert({
          lesson_id: targetId,
          position: nextPos,
          question: question.trim(),
          options: entries.map((e) => e.text),
        })
        .select("id")
        .single();
      if (ins.error || !ins.data) {
        setSaving(false);
        setNotice("Error: " + (ins.error?.message ?? "could not save"));
        return;
      }
      qid = ins.data.id as string;
    }

    const a = await supabase.from("quiz_answers").upsert({
      question_id: qid,
      correct_index: correctIndex,
      explanation: explanation.trim() || null,
    });
    if (a.error) {
      if (!editId) await supabase.from("quiz_questions").delete().eq("id", qid);
      setSaving(false);
      setNotice("Error saving the answer: " + a.error.message);
      return;
    }

    setSaving(false);
    setNotice(editId ? "Question updated." : "Question saved.");
    resetForm();
    await loadQuestions(targetId);
  }

  async function startEdit(q: QuestionRow) {
    setNotice("");
    const [qr, ar] = await Promise.all([
      supabase
        .from("quiz_questions")
        .select("question, options")
        .eq("id", q.id)
        .maybeSingle(),
      supabase
        .from("quiz_answers")
        .select("correct_index, explanation")
        .eq("question_id", q.id)
        .maybeSingle(),
    ]);
    const opts = ((qr.data?.options ?? []) as string[]).slice(0, 4);
    while (opts.length < 4) opts.push("");
    setEditId(q.id);
    setQuestion((qr.data?.question as string | undefined) ?? q.question);
    setOptions(opts);
    setCorrect((ar.data?.correct_index as number | undefined) ?? 0);
    setExplanation((ar.data?.explanation as string | null | undefined) ?? "");
    document.getElementById("question-form")?.scrollIntoView({ behavior: "smooth" });
  }

  async function deleteQuestion(id: string) {
    if (!window.confirm("Delete this question?")) return;
    const { error } = await supabase.from("quiz_questions").delete().eq("id", id);
    if (error) {
      setNotice("Error: " + error.message);
      return;
    }
    if (editId === id) resetForm();
    await loadQuestions(targetId);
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
          <Link href="/login" className="mt-4 inline-block text-blue-800 underline">
            Go to login
          </Link>
        </div>
      </main>
    );
  }

  const input = "mt-1 w-full rounded border p-2";
  const box = "mt-4 space-y-3 rounded-lg border bg-white p-5";
  const primary =
    "rounded bg-blue-800 px-4 py-2 font-semibold text-white disabled:opacity-50";
  const ghost =
    "rounded border border-blue-800 px-3 py-1 text-sm font-semibold text-blue-800";
  const tab = (on: boolean) =>
    "rounded px-4 py-2 font-semibold " +
    (on ? "bg-blue-800 text-white" : "border border-blue-800 text-blue-800");

  return (
    <main className="min-h-screen bg-slate-50 p-6 text-gray-900">
      <div className="mx-auto max-w-2xl">
        <Link href="/instructor" className="text-blue-800 underline">
          ← Instructor Dashboard
        </Link>
        <h1 className="mt-4 text-3xl font-bold">Questions</h1>

        <div className="mt-4 flex gap-2">
          <button type="button" className={tab(mode === "exercise")} onClick={() => setMode("exercise")}>
            Exercise questions
          </button>
          <button type="button" className={tab(mode === "exam")} onClick={() => setMode("exam")}>
            Final exam questions
          </button>
        </div>
        <p className="mt-2 text-sm text-gray-600">
          {mode === "exercise"
            ? "An exercise belongs to one lesson. Learners need 100% and can retry as often as they like."
            : "A final exam belongs to a module. Learners need 70%, have 3 attempts, and see only their score. About 8 to 10 questions works well."}
        </p>

        {notice && <p className="mt-4 rounded bg-blue-50 p-3 text-blue-900">{notice}</p>}

        <div className={box}>
          <div>
            <label className="block font-semibold">Course</label>
            <select className={input} value={courseId} onChange={(e) => setCourseId(e.target.value)}>
              {courses.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.title}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label className="block font-semibold">Module</label>
            <select className={input} value={moduleId} onChange={(e) => setModuleId(e.target.value)}>
              {modules.map((m) => (
                <option key={m.id} value={m.id}>
                  {m.position}. {m.title}
                </option>
              ))}
            </select>
          </div>
          {mode === "exercise" && (
            <div>
              <label className="block font-semibold">Lesson</label>
              <select className={input} value={exLessonId} onChange={(e) => setExLessonId(e.target.value)}>
                {exerciseLessons.map((l) => (
                  <option key={l.id} value={l.id}>
                    {l.title}
                  </option>
                ))}
              </select>
              {exerciseLessons.length === 0 && (
                <p className="mt-1 text-sm text-gray-500">This module has no lessons yet.</p>
              )}
            </div>
          )}
        </div>

        {mode === "exam" && (
          <div className={box}>
            {!examLesson ? (
              <>
                <p>This module has no final exam yet.</p>
                <button type="button" className={primary} onClick={createExam}>
                  Create the final exam for this module
                </button>
              </>
            ) : (
              <>
                <p>
                  <span className="font-semibold">{examLesson.title}</span>{" "}
                  <span className="rounded bg-gray-100 px-2 py-1 text-xs text-gray-700">
                    {examLesson.is_published ? "Published" : "Draft"}
                  </span>
                </p>
                <p className="text-sm text-gray-600">
                  While the exam is a draft, learners open the next module by completing all
                  lessons. Once published, they must pass the exam. To attach slides or a
                  notebook to this exam, edit it in section 3 of the{" "}
                  <Link href="/instructor" className="text-blue-800 underline">
                    dashboard
                  </Link>{" "}
                  and upload files in section 4 (Attach to this exam).
                </p>
                <button type="button" className={ghost} onClick={toggleExam}>
                  {examLesson.is_published ? "Unpublish exam" : "Publish exam"}
                </button>
              </>
            )}
          </div>
        )}

        {targetId && (
          <>
            <h2 className="mt-8 text-xl font-semibold">
              Questions for: {targetTitle} ({questions.length})
            </h2>
            <div className="mt-3 space-y-2">
              {questions.length === 0 && <p className="text-gray-500">No questions yet.</p>}
              {questions.map((q, i) => (
                <div
                  key={q.id}
                  className="flex items-start justify-between gap-3 rounded-lg border bg-white p-3"
                >
                  <span>
                    <span className="font-semibold">{i + 1}.</span> {q.question}
                  </span>
                  <span className="flex shrink-0 gap-2">
                    <button type="button" className={ghost} onClick={() => startEdit(q)}>
                      Edit
                    </button>
                    <button
                      type="button"
                      className="rounded border border-red-600 px-3 py-1 text-sm font-semibold text-red-700"
                      onClick={() => deleteQuestion(q.id)}
                    >
                      Delete
                    </button>
                  </span>
                </div>
              ))}
            </div>

            <div id="question-form" className={box}>
              <h3 className="font-semibold">{editId ? "Edit question" : "Add a question"}</h3>
              <div>
                <label className="block font-semibold">Question</label>
                <textarea className={input + " h-24"} value={question} onChange={(e) => setQuestion(e.target.value)} />
              </div>
              {LETTERS.map((letter, i) => (
                <div key={letter}>
                  <label className="block font-semibold">
                    Option {letter}
                    {i >= 2 ? " (optional)" : ""}
                  </label>
                  <input
                    className={input}
                    value={options[i]}
                    onChange={(e) => {
                      const next = [...options];
                      next[i] = e.target.value;
                      setOptions(next);
                    }}
                  />
                </div>
              ))}
              <div>
                <label className="block font-semibold">Correct answer</label>
                <select className={input} value={correct} onChange={(e) => setCorrect(parseInt(e.target.value))}>
                  {LETTERS.map((letter, i) => (
                    <option key={letter} value={i}>
                      Option {letter}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block font-semibold">
                  Explanation shown after answering (exercises only, optional)
                </label>
                <textarea className={input + " h-20"} value={explanation} onChange={(e) => setExplanation(e.target.value)} />
              </div>
              <div className="flex gap-2">
                <button type="button" className={primary} onClick={saveQuestion} disabled={saving}>
                  {saving ? "Saving..." : editId ? "Update question" : "Save question"}
                </button>
                {editId && (
                  <button type="button" className={ghost} onClick={resetForm}>
                    Cancel
                  </button>
                )}
              </div>
            </div>
          </>
        )}
      </div>
    </main>
  );
}