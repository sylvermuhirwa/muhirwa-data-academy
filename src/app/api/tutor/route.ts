import { NextResponse } from "next/server";
import { createClient } from "@supabase/supabase-js";

const MODELS = Array.from(
  new Set(
    [process.env.GEMINI_MODEL, "gemini-flash-latest", "gemini-flash-lite-latest"].filter(
      (m): m is string => !!m
    )
  )
);
const TIMEOUT_MS = 12000;
const LIMIT = 20;
const WINDOW_MS = 60 * 60 * 1000;
const hits = new Map<string, number[]>();

function tooMany(key: string) {
  const now = Date.now();
  const recent = (hits.get(key) ?? []).filter((t) => now - t < WINDOW_MS);
  if (recent.length >= LIMIT) {
    hits.set(key, recent);
    return true;
  }
  recent.push(now);
  hits.set(key, recent);
  return false;
}

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

type Msg = { role: "user" | "model"; text: string };

async function askModel(model: string, key: string, payload: unknown) {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), TIMEOUT_MS);
  try {
    const res = await fetch(
      `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent`,
      {
        method: "POST",
        headers: { "Content-Type": "application/json", "x-goog-api-key": key },
        body: JSON.stringify(payload),
        signal: controller.signal,
      }
    );
    if (!res.ok) {
      const detail = await res.text();
      console.error("Gemini error", model, res.status, detail.slice(0, 300));
      return { status: res.status, reply: "" };
    }
    const data = await res.json();
    const parts: { text?: string }[] =
      data?.candidates?.[0]?.content?.parts ?? [];
    const reply = parts.map((p) => p.text ?? "").join("").trim();
    return { status: 200, reply };
  } catch {
    console.error("Gemini timeout or network error", model);
    return { status: 0, reply: "" };
  } finally {
    clearTimeout(timer);
  }
}

export async function POST(req: Request) {
  const key = process.env.GEMINI_API_KEY;
  if (!key) {
    return NextResponse.json(
      { error: "The tutor is not set up yet." },
      { status: 500 }
    );
  }

  const authHeader = req.headers.get("authorization") ?? "";
  const token = authHeader.startsWith("Bearer ") ? authHeader.slice(7).trim() : "";
  if (!token) {
    return NextResponse.json(
      { error: "Please log in to use the tutor." },
      { status: 401 }
    );
  }

  const db = createClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY!,
    {
      global: { headers: { Authorization: `Bearer ${token}` } },
      auth: { persistSession: false, autoRefreshToken: false },
    }
  );

  const { data: userData, error: userError } = await db.auth.getUser(token);
  if (userError || !userData.user) {
    return NextResponse.json(
      { error: "Your session has expired. Please log in again." },
      { status: 401 }
    );
  }

  if (tooMany(userData.user.id)) {
    return NextResponse.json(
      { error: "You have asked many questions. Please try again in a little while." },
      { status: 429 }
    );
  }

  let body: { lessonId?: string; messages?: { role?: string; text?: string }[] };
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: "Bad request." }, { status: 400 });
  }

  const lessonId = body.lessonId ?? "";
  if (!UUID.test(lessonId)) {
    return NextResponse.json({ error: "Bad request." }, { status: 400 });
  }

  const messages: Msg[] = (body.messages ?? [])
    .slice(-8)
    .map((m) => ({
      role: m.role === "model" ? ("model" as const) : ("user" as const),
      text: String(m.text ?? "").slice(0, 1500),
    }))
    .filter((m) => m.text.trim() !== "");

  while (messages.length > 0 && messages[0].role === "model") messages.shift();

  if (messages.length === 0 || messages[messages.length - 1].role !== "user") {
    return NextResponse.json({ error: "Bad request." }, { status: 400 });
  }

  const { data: allowed } = await db.rpc("can_access_lesson", {
    p_lesson: lessonId,
  });
  if (allowed !== true) {
    return NextResponse.json(
      { error: "This lesson is locked for your account." },
      { status: 403 }
    );
  }

  const { data: lesson } = await db
    .from("lessons")
    .select("title")
    .eq("id", lessonId)
    .eq("is_published", true)
    .maybeSingle();

  if (!lesson) {
    return NextResponse.json({ error: "Lesson not found." }, { status: 404 });
  }

  const { data: content } = await db
    .from("lesson_content")
    .select("transcript")
    .eq("lesson_id", lessonId)
    .maybeSingle();

  const material = (content?.transcript ?? "").slice(0, 20000);

  const system = `You are the friendly AI tutor of ${"Muhirwa Data Academy"}, helping learners in Rwanda and across Africa learn practical data analytics (Excel, SQL, Power BI, Python).

The learner is studying this lesson: "${lesson.title}".

LESSON MATERIAL (the instructor's own words):
"""
${material || "(No transcript has been added for this lesson yet.)"}
"""

Rules:
- Base your answers on the lesson material. If the question is not covered by it, say so honestly, then give a short general explanation and suggest the learner ask the instructor.
- Use simple, plain language. Where it helps, use local examples: a shop in Kigali, a farmer selling maize, mobile money transactions, prices in RWF.
- For Excel formulas, SQL queries or Python code: do NOT give the full final answer straight away. First ask what they tried, or give a hint, or explain the next single step. Show the full solution only if the learner has tried and is still stuck, or asks again for it.
- When a learner shares a formula or code that has an error, point to where the problem is and explain why, then let them fix it.
- Keep replies short, at most about 150 words, with short paragraphs.
- Do not use markdown formatting such as ** or backticks. Write formulas on their own line in plain text.
- Reply in the language the learner writes in (English, French or Kinyarwanda).
- Stay on the lesson and on learning. Politely decline unrelated requests.`;

  const payload = {
    systemInstruction: { parts: [{ text: system }] },
    contents: messages.map((m) => ({
      role: m.role,
      parts: [{ text: m.text }],
    })),
    generationConfig: { maxOutputTokens: 1500, temperature: 0.5 },
  };

  let lastStatus = 0;
  for (const model of MODELS) {
    const result = await askModel(model, key, payload);
    if (result.status === 200 && result.reply) {
      return NextResponse.json({ reply: result.reply });
    }
    lastStatus = result.status;
  }

  if (lastStatus === 429 || lastStatus === 503 || lastStatus === 0) {
    return NextResponse.json(
      { error: "The tutor is very busy right now. Please try again in a minute." },
      { status: 503 }
    );
  }
  return NextResponse.json(
    { error: "The tutor could not answer right now. Please try again." },
    { status: 502 }
  );
}