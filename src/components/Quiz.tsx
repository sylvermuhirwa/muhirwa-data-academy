"use client";

import { useEffect, useState } from "react";
import { supabase } from "@/lib/supabase";
import { SITE } from "@/lib/site";

type Question = {
  id: string;
  position: number;
  question: string;
  options: string[];
};

type Result = {
  question_id: string;
  correct: boolean;
  correct_index: number;
  explanation: string | null;
};

type Graded = {
  score: number;
  total: number;
  results: Result[];
  completed?: boolean;
  demo?: boolean;
};

type ExamResult = {
  score: number;
  total: number;
  passed: boolean;
  attempts_used: number;
  attempts_left: number;
  removed: boolean;
  demo?: boolean;
};

const REASONS: Record<string, string> = {
  login: "Please log in to save your progress.",
  not_enrolled: "Please enroll in the course first.",
  locked: "This module is locked. Pass the previous module's exam first.",
  removed: "You were removed from this course after using all exam attempts.",
  lessons_incomplete: "Complete all the lessons in this module before the exam.",
  already_passed: "You have already passed this exam.",
  no_attempts_left: "You have no attempts left for this exam.",
  no_questions: "This exam has no questions yet.",
};

export default function Quiz({
  lessonId,
  itemType,
}: {
  lessonId: string;
  itemType: string;
}) {
  const isExam = itemType === "exam";
  const [questions, setQuestions] = useState<Question[]>([]);
  const [loaded, setLoaded] = useState(false);
  const [loggedIn, setLoggedIn] = useState(false);
  const [isDemo, setIsDemo] = useState(false);
  const [attemptsUsed, setAttemptsUsed] = useState(0);
  const [alreadyPassed, setAlreadyPassed] = useState(false);
  const [answers, setAnswers] = useState<Record<string, number>>({});
  const [graded, setGraded] = useState<Graded | null>(null);
  const [exam, setExam] = useState<ExamResult | null>(null);
  const [message, setMessage] = useState("");
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    async function load() {
      const { data } = await supabase
        .from("quiz_questions")
        .select("id, position, question, options")
        .eq("lesson_id", lessonId)
        .order("position");
      setQuestions((data ?? []) as Question[]);

      const { data: sess } = await supabase.auth.getSession();
      const user = sess.session?.user;
      if (user) {
        setLoggedIn(true);
        const demo = user.email === SITE.demoEmail;
        setIsDemo(demo);
        if (isExam && !demo) {
          const { data: rows } = await supabase
            .from("exam_attempts")
            .select("passed")
            .eq("user_id", user.id)
            .eq("lesson_id", lessonId);
          const list = rows ?? [];
          setAttemptsUsed(list.length);
          setAlreadyPassed(list.some((r) => r.passed));
        }
      }
      setLoaded(true);
    }
    load();
  }, [lessonId, isExam]);

  async function submit() {
    setMessage("");
    if (Object.keys(answers).length < questions.length) {
      setMessage("Please answer every question before submitting.");
      return;
    }

    if (isExam) {
      if (!loggedIn) {
        setMessage("Please log in to take the exam.");
        return;
      }
      if (
        !isDemo &&
        !window.confirm(
          `Submit your exam? This uses attempt ${attemptsUsed + 1} of 3.`
        )
      ) {
        return;
      }
      setBusy(true);
      const { data, error } = await supabase.rpc("submit_exam", {
        p_lesson_id: lessonId,
        p_answers: answers,
      });
      setBusy(false);
      if (error || !data) {
        setMessage("Could not submit the exam. Please try again.");
        return;
      }
      if (data.ok === false) {
        setMessage(REASONS[data.reason] ?? "Could not submit the exam.");
        return;
      }
      const r = data as ExamResult;
      setExam(r);
      if (r.passed) window.dispatchEvent(new Event("lesson-progress"));
      if (!r.demo) {
        setAttemptsUsed(r.attempts_used);
        if (r.passed) setAlreadyPassed(true);
      }
      return;
    }

    setBusy(true);
    let data: unknown = null;
    let failed = false;
    if (loggedIn) {
      const res = await supabase.rpc("submit_exercise", {
        p_lesson_id: lessonId,
        p_answers: answers,
      });
      data = res.data;
      failed = !!res.error;
    } else {
      const res = await supabase.rpc("grade_quiz", {
        p_lesson_id: lessonId,
        p_answers: answers,
      });
      data = res.data;
      failed = !!res.error;
    }
    setBusy(false);

    if (failed || !data) {
      setMessage("Could not check your answers. Please try again.");
      return;
    }
    const d = data as Graded & { ok?: boolean; reason?: string };
    if (d.ok === false) {
      setMessage(REASONS[d.reason ?? ""] ?? "Could not check your answers.");
      return;
    }
    setGraded(d);
    if (d.completed) window.dispatchEvent(new Event("lesson-progress"));
  }

  function retry() {
    setAnswers({});
    setGraded(null);
    setExam(null);
    setMessage("");
  }

  if (!loaded || questions.length === 0) return null;

  const resultFor = (id: string) =>
    graded?.results.find((r) => r.question_id === id);

  const locked =
    isExam &&
    !isDemo &&
    (alreadyPassed || (attemptsUsed >= 3 && !exam) || exam?.removed === true);

  return (
    <div className="mt-8 rounded-lg border bg-white p-5">
      <h2 className="text-xl font-semibold">
        {isExam ? "Final exam" : "Exercise"}
      </h2>

      {isExam && (
        <p className="mt-1 text-sm text-gray-600">
          Pass mark: 70%. You have 3 attempts.
          {!isDemo && loggedIn && ` Attempts used: ${attemptsUsed} of 3.`}
        </p>
      )}
      {!isExam && (
        <p className="mt-1 text-sm text-gray-600">
          You need 100% to complete this lesson. You can try as many times as you
          like.
        </p>
      )}

      {isExam && alreadyPassed && !exam && (
        <p className="mt-4 rounded bg-green-50 p-3 font-semibold text-green-800">
          ✓ You passed this exam.
        </p>
      )}

      {isExam && !alreadyPassed && attemptsUsed >= 3 && !exam && !isDemo && (
        <p className="mt-4 rounded bg-red-50 p-3 text-red-700">
          You have used all 3 attempts. Please contact the instructor.
        </p>
      )}

      {isExam && exam && (
        <div
          className={
            "mt-4 rounded p-3 " +
            (exam.passed ? "bg-green-50 text-green-800" : "bg-red-50 text-red-700")
          }
        >
          <p className="font-semibold">
            Your score: {exam.score} / {exam.total} (
            {Math.round((exam.score / exam.total) * 100)}%)
          </p>
          {exam.passed ? (
            <p className="mt-1">
              ✓ You passed. Go back to the course page to open the next module.
            </p>
          ) : exam.removed ? (
            <p className="mt-1">
              You did not pass and have used all 3 attempts. You have been removed
              from this course. Please contact the instructor.
            </p>
          ) : (
            <p className="mt-1">
              Not passed this time. Attempts left: {exam.attempts_left}.
            </p>
          )}
          {exam.demo && (
            <p className="mt-1 text-sm">Demo mode: nothing was saved.</p>
          )}
        </div>
      )}

      {!isExam && graded && (
        <div
          className={
            "mt-4 rounded p-3 font-semibold " +
            (graded.score === graded.total
              ? "bg-green-50 text-green-800"
              : "bg-amber-100 text-amber-900")
          }
        >
          Your score: {graded.score} / {graded.total}
          {graded.score === graded.total
            ? graded.demo
              ? " ✓ Well done. Demo mode: progress is not saved."
              : graded.completed
                ? " ✓ Lesson completed."
                : " ✓ Well done."
            : " You need 100% to complete this lesson. Check the explanations and try again."}
        </div>
      )}

      {!locked && !(isExam && exam) && (
        <div className="mt-4 space-y-6">
          {questions.map((q) => {
            const result = resultFor(q.id);
            return (
              <div key={q.id}>
                <p className="font-semibold">
                  {q.position}. {q.question}
                </p>
                <div className="mt-2 space-y-2">
                  {q.options.map((option, i) => {
                    const isCorrect = result && result.correct_index === i;
                    const isWrongPick =
                      result && answers[q.id] === i && !result.correct;
                    return (
                      <label
                        key={i}
                        className={
                          "flex cursor-pointer items-center gap-2 rounded border p-2 " +
                          (isCorrect
                            ? "border-green-600 bg-green-50"
                            : isWrongPick
                              ? "border-red-500 bg-red-50"
                              : "")
                        }
                      >
                        <input
                          type="radio"
                          name={q.id}
                          disabled={!!graded}
                          checked={answers[q.id] === i}
                          onChange={() => setAnswers({ ...answers, [q.id]: i })}
                        />
                        <span>{option}</span>
                      </label>
                    );
                  })}
                </div>
                {result && (
                  <p
                    className={
                      "mt-2 text-sm " +
                      (result.correct ? "text-green-700" : "text-red-700")
                    }
                  >
                    {result.correct ? "Correct." : "Not quite."}{" "}
                    {result.explanation ?? ""}
                  </p>
                )}
              </div>
            );
          })}
        </div>
      )}

      {message && <p className="mt-4 text-red-600">{message}</p>}

      <div className="mt-5">
        {!isExam && graded ? (
          <button
            type="button"
            onClick={retry}
            className="rounded border border-amber-600 px-5 py-3 font-semibold text-amber-700"
          >
            Try again
          </button>
        ) : isExam && exam ? (
          !exam.passed && !exam.removed && (exam.attempts_left > 0 || exam.demo) ? (
            <button
              type="button"
              onClick={retry}
              className="rounded border border-amber-600 px-5 py-3 font-semibold text-amber-700"
            >
              Take it again
            </button>
          ) : null
        ) : !locked ? (
          <button
            type="button"
            onClick={submit}
            disabled={busy}
            className="rounded bg-amber-600 px-5 py-3 font-semibold text-white disabled:opacity-50"
          >
            {busy ? "Checking..." : isExam ? "Submit exam" : "Submit answers"}
          </button>
        ) : null}
      </div>
    </div>
  );
}