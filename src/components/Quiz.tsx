"use client";

import { useEffect, useState } from "react";
import { supabase } from "@/lib/supabase";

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

type Graded = { score: number; total: number; results: Result[] };

export default function Quiz({ lessonId }: { lessonId: string }) {
  const [questions, setQuestions] = useState<Question[]>([]);
  const [loaded, setLoaded] = useState(false);
  const [answers, setAnswers] = useState<Record<string, number>>({});
  const [graded, setGraded] = useState<Graded | null>(null);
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
      setLoaded(true);
    }
    load();
  }, [lessonId]);

  async function submit() {
    setMessage("");
    if (Object.keys(answers).length < questions.length) {
      setMessage("Please answer every question before submitting.");
      return;
    }
    setBusy(true);
    const { data, error } = await supabase.rpc("grade_quiz", {
      p_lesson_id: lessonId,
      p_answers: answers,
    });
    setBusy(false);
    if (error || !data) {
      setMessage("Could not grade the quiz. Please try again.");
      return;
    }
    setGraded(data as Graded);
  }

  function retry() {
    setAnswers({});
    setGraded(null);
    setMessage("");
  }

  if (!loaded || questions.length === 0) return null;

  const resultFor = (id: string) =>
    graded?.results.find((r) => r.question_id === id);

  return (
    <div className="mt-8 rounded-lg border bg-white p-5">
      <h2 className="text-xl font-semibold">Quiz</h2>

      {graded && (
        <p className="mt-3 rounded bg-amber-100 p-3 font-semibold text-amber-900">
          Your score: {graded.score} / {graded.total}
        </p>
      )}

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

      {message && <p className="mt-4 text-red-600">{message}</p>}

      <div className="mt-5">
        {graded ? (
          <button
            type="button"
            onClick={retry}
            className="rounded border border-amber-600 px-5 py-3 font-semibold text-amber-700"
          >
            Try again
          </button>
        ) : (
          <button
            type="button"
            onClick={submit}
            disabled={busy}
            className="rounded bg-amber-600 px-5 py-3 font-semibold text-white disabled:opacity-50"
          >
            {busy ? "Checking..." : "Submit answers"}
          </button>
        )}
      </div>
    </div>
  );
}