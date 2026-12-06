"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { supabase } from "@/lib/supabase";

type Course = {
  id: string;
  title: string;
  description: string | null;
  price_rwf: number;
  is_published: boolean;
  prerequisite_course_id: string | null;
};
type ModuleRow = {
  id: string;
  title: string;
  description: string | null;
  position: number;
  is_published: boolean;
};
type LessonRow = {
  id: string;
  module_id: string | null;
  title: string;
  position: number;
  item_type: string;
  is_published: boolean;
  release_week: number;
};
type ResourceRow = {
  id: string;
  lesson_id: string | null;
  title: string;
  kind: string;
  file_path: string;
};

const TYPES = ["video", "slides", "reading", "exercise", "quiz", "exam"];
const DEFAULT_NOTICE =
  "We are improving the platform. Some features may not work for a short time.";

function safeName(name: string) {
  return name.replace(/[^a-zA-Z0-9._-]/g, "_");
}

export default function InstructorPage() {
  const [status, setStatus] = useState<"loading" | "denied" | "ok">("loading");
  const [notice, setNotice] = useState("");
  const [courses, setCourses] = useState<Course[]>([]);
  const [courseId, setCourseId] = useState("");
  const [modules, setModules] = useState<ModuleRow[]>([]);
  const [lessons, setLessons] = useState<LessonRow[]>([]);
  const [resources, setResources] = useState<ResourceRow[]>([]);

  const [maintOn, setMaintOn] = useState(false);
  const [maintMsg, setMaintMsg] = useState("");

  const [cEdit, setCEdit] = useState("");
  const [cTitle, setCTitle] = useState("");
  const [cDesc, setCDesc] = useState("");
  const [cPrice, setCPrice] = useState("0");
  const [cPub, setCPub] = useState(true);
  const [cPre, setCPre] = useState("");

  const [mEdit, setMEdit] = useState("");
  const [mTitle, setMTitle] = useState("");
  const [mDesc, setMDesc] = useState("");
  const [mPos, setMPos] = useState("1");
  const [mPub, setMPub] = useState(true);

  const [lEdit, setLEdit] = useState("");
  const [lModule, setLModule] = useState("");
  const [lType, setLType] = useState("video");
  const [lTitle, setLTitle] = useState("");
  const [lPos, setLPos] = useState("1");
  const [lWeek, setLWeek] = useState("1");
  const [lIntro, setLIntro] = useState("");
  const [lVideo, setLVideo] = useState("");
  const [lTranscript, setLTranscript] = useState("");
  const [lPub, setLPub] = useState(true);
  const [lSlidesPath, setLSlidesPath] = useState<string | null>(null);
  const [lFile, setLFile] = useState<File | null>(null);
  const [lFileKey, setLFileKey] = useState(0);
  const [lBusy, setLBusy] = useState(false);

  const [rLesson, setRLesson] = useState("");
  const [rTitle, setRTitle] = useState("");
  const [rKind, setRKind] = useState("dataset");
  const [rFile, setRFile] = useState<File | null>(null);
  const [rFileKey, setRFileKey] = useState(0);
  const [rBusy, setRBusy] = useState(false);

  function resetCourseForm() {
    setCEdit("");
    setCTitle("");
    setCDesc("");
    setCPrice("0");
    setCPub(true);
    setCPre("");
  }
  function resetModuleForm() {
    setMEdit("");
    setMTitle("");
    setMDesc("");
    setMPos("1");
    setMPub(true);
  }
  function resetLessonForm() {
    setLEdit("");
    setLTitle("");
    setLIntro("");
    setLVideo("");
    setLTranscript("");
    setLSlidesPath(null);
    setLFile(null);
    setLFileKey((k) => k + 1);
    setLPub(true);
    setLType("video");
    setLWeek("1");
  }
  function editCourse(c: Course) {
    setCEdit(c.id);
    setCTitle(c.title);
    setCDesc(c.description ?? "");
    setCPrice(String(c.price_rwf));
    setCPub(c.is_published);
    setCPre(c.prerequisite_course_id ?? "");
  }

  async function loadSettings() {
    const { data } = await supabase
      .from("site_settings")
      .select("maintenance_on, maintenance_message")
      .eq("id", 1)
      .maybeSingle();
    setMaintOn(!!data?.maintenance_on);
    setMaintMsg((data?.maintenance_message as string | undefined) ?? "");
  }

  async function saveSettings() {
    const { error } = await supabase
      .from("site_settings")
      .update({
        maintenance_on: maintOn,
        maintenance_message: maintMsg.trim() || DEFAULT_NOTICE,
        updated_at: new Date().toISOString(),
      })
      .eq("id", 1);
    setNotice(
      error
        ? "Error: " + error.message
        : maintOn
          ? "Maintenance notice is now ON for everyone."
          : "Maintenance notice is OFF."
    );
  }

  async function loadCourses(keep?: string) {
    const { data } = await supabase
      .from("courses")
      .select("id, title, description, price_rwf, is_published, prerequisite_course_id")
      .order("created_at");
    const list = (data ?? []) as Course[];
    setCourses(list);
    setCourseId((prev) => {
      const want = keep ?? prev;
      return list.some((c) => c.id === want) ? want : (list[0]?.id ?? "");
    });
  }

  async function loadCourseContent(id: string) {
    if (!id) {
      setModules([]);
      setLessons([]);
      setResources([]);
      return;
    }
    const [m, l, r] = await Promise.all([
      supabase
        .from("modules")
        .select("id, title, description, position, is_published")
        .eq("course_id", id)
        .order("position"),
      supabase
        .from("lessons")
        .select("id, module_id, title, position, item_type, is_published, release_week")
        .eq("course_id", id)
        .order("position"),
      supabase
        .from("resources")
        .select("id, lesson_id, title, kind, file_path")
        .eq("course_id", id)
        .order("created_at"),
    ]);
    setModules((m.data ?? []) as ModuleRow[]);
    setLessons((l.data ?? []) as LessonRow[]);
    setResources((r.data ?? []) as ResourceRow[]);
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
      if (role?.role === "instructor") {
        setStatus("ok");
        loadCourses();
        loadSettings();
      } else {
        setStatus("denied");
      }
    }
    check();
  }, []);

  useEffect(() => {
    resetModuleForm();
    resetLessonForm();
    setRLesson("");
    loadCourseContent(courseId);
  }, [courseId]);

  async function saveCourse() {
    setNotice("");
    if (!cTitle.trim()) {
      setNotice("Please enter a course title.");
      return;
    }
    const row = {
      title: cTitle.trim(),
      description: cDesc.trim(),
      price_rwf: parseInt(cPrice) || 0,
      is_published: cPub,
      prerequisite_course_id: cPre || null,
    };
    const res = cEdit
      ? await supabase.from("courses").update(row).eq("id", cEdit)
      : await supabase.from("courses").insert(row);
    if (res.error) {
      setNotice("Error: " + res.error.message);
      return;
    }
    setNotice(cEdit ? "Course updated." : "Course added.");
    resetCourseForm();
    await loadCourses();
  }

  async function deleteCourse(c: Course) {
    if (
      !window.confirm(
        `Delete the course "${c.title}" with ALL its modules, lessons, questions and enrollments? This cannot be undone.`
      )
    )
      return;
    const { error } = await supabase.from("courses").delete().eq("id", c.id);
    if (error) {
      setNotice("Error: " + error.message);
      return;
    }
    setNotice("Course deleted.");
    await loadCourses();
  }

  async function saveModule() {
    setNotice("");
    if (!courseId) {
      setNotice("Choose a course first.");
      return;
    }
    if (!mTitle.trim()) {
      setNotice("Please enter a module title.");
      return;
    }
    const row = {
      course_id: courseId,
      title: mTitle.trim(),
      description: mDesc.trim() || null,
      position: parseInt(mPos) || 1,
      is_published: mPub,
    };
    const res = mEdit
      ? await supabase.from("modules").update(row).eq("id", mEdit)
      : await supabase.from("modules").insert(row);
    if (res.error) {
      setNotice("Error: " + res.error.message);
      return;
    }
    setNotice(mEdit ? "Module updated." : "Module added.");
    const next = (parseInt(mPos) || 1) + 1;
    resetModuleForm();
    setMPos(String(next));
    await loadCourseContent(courseId);
  }

  async function removeSlidesFor(ids: string[]) {
    const { data } = await supabase
      .from("lesson_content")
      .select("slides_path")
      .in("lesson_id", ids);
    const paths = (data ?? [])
      .map((r) => r.slides_path as string | null)
      .filter((p): p is string => !!p);
    if (paths.length > 0) await supabase.storage.from("slides").remove(paths);
  }

  async function deleteModule(m: ModuleRow) {
    if (
      !window.confirm(
        `Delete the module "${m.title}" and ALL lessons inside it? This cannot be undone.`
      )
    )
      return;
    const inside = lessons.filter((l) => l.module_id === m.id).map((l) => l.id);
    if (inside.length > 0) {
      await removeSlidesFor(inside);
      const r = await supabase.from("lessons").delete().in("id", inside);
      if (r.error) {
        setNotice("Error: " + r.error.message);
        return;
      }
    }
    const { error } = await supabase.from("modules").delete().eq("id", m.id);
    if (error) {
      setNotice("Error: " + error.message);
      return;
    }
    setNotice("Module deleted.");
    await loadCourseContent(courseId);
  }

  async function editLesson(l: LessonRow) {
    setLEdit(l.id);
    setLModule(l.module_id ?? "");
    setLType(l.item_type);
    setLTitle(l.title);
    setLPos(String(l.position));
    setLWeek(String(l.release_week ?? 1));
    setLPub(l.is_published);
    setLFile(null);
    setLFileKey((k) => k + 1);
    const { data } = await supabase
      .from("lesson_content")
      .select("intro, video_url, slides_path, transcript")
      .eq("lesson_id", l.id)
      .maybeSingle();
    setLIntro(data?.intro ?? "");
    setLVideo(data?.video_url ?? "");
    setLTranscript(data?.transcript ?? "");
    setLSlidesPath(data?.slides_path ?? null);
    document.getElementById("lesson-form")?.scrollIntoView({ behavior: "smooth" });
  }

  async function saveLesson() {
    setNotice("");
    if (!courseId) {
      setNotice("Choose a course first.");
      return;
    }
    if (!lTitle.trim()) {
      setNotice("Please enter a lesson title.");
      return;
    }
    if (
      lModule !== "" &&
      lessons.some(
        (x) =>
          x.id !== lEdit &&
          x.module_id === lModule &&
          x.position === (parseInt(lPos) || 1)
      )
    ) {
      setNotice(
        "Another lesson in this module already uses that order number. Please choose a different number."
      );
      return;
    }
    if (lFile) {
      if (lFile.type !== "application/pdf") {
        setNotice("Slides must be a PDF file.");
        return;
      }
      if (lFile.size > 20 * 1024 * 1024) {
        setNotice("The PDF is larger than 20 MB.");
        return;
      }
    }

    setLBusy(true);
    let slidesPath = lSlidesPath;
    if (lFile) {
      const path = `${courseId}/${Date.now()}.pdf`;
      const up = await supabase.storage
        .from("slides")
        .upload(path, lFile, { contentType: "application/pdf" });
      if (up.error) {
        setLBusy(false);
        setNotice("Upload error: " + up.error.message);
        return;
      }
      if (lSlidesPath) await supabase.storage.from("slides").remove([lSlidesPath]);
      slidesPath = path;
    }

    const row = {
      course_id: courseId,
      module_id: lModule || null,
      item_type: lType,
      title: lTitle.trim(),
      position: parseInt(lPos) || 1,
      release_week: Math.min(52, Math.max(1, parseInt(lWeek) || 1)),
      is_published: lPub,
    };

    let lessonId = lEdit;
    if (lEdit) {
      const r = await supabase.from("lessons").update(row).eq("id", lEdit);
      if (r.error) {
        setLBusy(false);
        setNotice("Error: " + r.error.message);
        return;
      }
    } else {
      const r = await supabase.from("lessons").insert(row).select("id").single();
      if (r.error || !r.data) {
        setLBusy(false);
        setNotice("Error: " + (r.error?.message ?? "could not save"));
        return;
      }
      lessonId = r.data.id as string;
    }

    const c = await supabase.from("lesson_content").upsert({
      lesson_id: lessonId,
      intro: lIntro.trim() || null,
      video_url: lVideo.trim() || null,
      slides_path: slidesPath,
      transcript: lTranscript.trim() || null,
    });
    setLBusy(false);
    if (c.error) {
      setNotice("Error saving content: " + c.error.message);
      return;
    }
    setNotice(lEdit ? "Lesson updated." : "Lesson added.");
    const next = (parseInt(lPos) || 1) + 1;
    resetLessonForm();
    setLPos(String(next));
    await loadCourseContent(courseId);
  }

  async function deleteLesson(l: LessonRow) {
    if (
      !window.confirm(
        `Delete the lesson "${l.title}" with its questions and progress? This cannot be undone.`
      )
    )
      return;
    await removeSlidesFor([l.id]);
    const { error } = await supabase.from("lessons").delete().eq("id", l.id);
    if (error) {
      setNotice("Error: " + error.message);
      return;
    }
    setNotice("Lesson deleted.");
    await loadCourseContent(courseId);
  }

  async function saveResource() {
    setNotice("");
    if (!courseId) {
      setNotice("Choose a course first.");
      return;
    }
    if (!rTitle.trim()) {
      setNotice("Please enter a title for the file.");
      return;
    }
    if (!rFile) {
      setNotice("Please choose a file.");
      return;
    }
    if (rFile.size > 50 * 1024 * 1024) {
      setNotice("The file is larger than 50 MB.");
      return;
    }
    setRBusy(true);
    const path = `${courseId}/${Date.now()}-${safeName(rFile.name)}`;
    const up = await supabase.storage.from("resources").upload(path, rFile);
    if (up.error) {
      setRBusy(false);
      setNotice("Upload error: " + up.error.message);
      return;
    }
    const { error } = await supabase.from("resources").insert({
      course_id: courseId,
      lesson_id: rLesson || null,
      title: rTitle.trim(),
      kind: rKind,
      file_path: path,
    });
    setRBusy(false);
    if (error) {
      setNotice("Error: " + error.message);
      return;
    }
    setNotice("File uploaded.");
    setRTitle("");
    setRFile(null);
    setRFileKey((k) => k + 1);
    await loadCourseContent(courseId);
  }

  async function deleteResource(r: ResourceRow) {
    if (!window.confirm(`Delete the file "${r.title}"?`)) return;
    await supabase.storage.from("resources").remove([r.file_path]);
    const { error } = await supabase.from("resources").delete().eq("id", r.id);
    if (error) {
      setNotice("Error: " + error.message);
      return;
    }
    setNotice("File deleted.");
    await loadCourseContent(courseId);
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
  const primary =
    "rounded bg-blue-800 px-4 py-2 font-semibold text-white disabled:opacity-50";
  const ghost =
    "rounded border border-blue-800 px-3 py-1 text-sm font-semibold text-blue-800";
  const danger =
    "rounded border border-red-600 px-3 py-1 text-sm font-semibold text-red-700";
  const box = "mt-3 space-y-3 rounded-lg border bg-white p-5";
  const row = "flex flex-wrap items-center justify-between gap-2 rounded border bg-white p-3";

  const groups = [
    ...modules.map((m) => ({
      key: m.id,
      title: `${m.position}. ${m.title}`,
      items: lessons.filter((l) => l.module_id === m.id),
    })),
    {
      key: "none",
      title: "No module",
      items: lessons.filter(
        (l) => !l.module_id || !modules.some((m) => m.id === l.module_id)
      ),
    },
  ];

  return (
    <main className="min-h-screen bg-slate-50 p-6 text-gray-900">
      <div className="mx-auto max-w-2xl">
        <Link href="/" className="text-blue-800 underline">
          ← Home
        </Link>
        <h1 className="mt-4 text-3xl font-bold">Instructor Dashboard</h1>
        <div className="mt-3 flex flex-wrap gap-2">
          <Link href="/instructor/quiz" className={ghost}>
            Quiz and exam questions
          </Link>
          <Link href="/instructor/feedback" className={ghost}>
            Messages
          </Link>
          <Link href="/instructor/learners" className={ghost}>
            Learners
          </Link>
        </div>
        {notice && (
          <p className="mt-4 rounded bg-blue-50 p-3 text-blue-900">{notice}</p>
        )}

        <div
          className={
            "mt-6 rounded-lg border p-4 " +
            (maintOn ? "border-yellow-400 bg-yellow-50" : "bg-white")
          }
        >
          <label className="flex items-center gap-2 font-semibold">
            <input
              type="checkbox"
              checked={maintOn}
              onChange={(e) => setMaintOn(e.target.checked)}
            />
            Show a maintenance notice to everyone
          </label>
          <textarea
            className={input + " h-16"}
            value={maintMsg}
            onChange={(e) => setMaintMsg(e.target.value)}
            placeholder={DEFAULT_NOTICE}
          />
          <button type="button" className={primary + " mt-2"} onClick={saveSettings}>
            Save notice
          </button>
        </div>

        <h2 className="mt-8 text-xl font-semibold">1. Courses</h2>
        <div className="mt-3 space-y-2">
          {courses.map((c) => (
            <div key={c.id} className={row}>
              <span>
                <span className="font-semibold">{c.title}</span>{" "}
                <span className="text-sm text-gray-500">
                  {c.price_rwf === 0 ? "Free" : `${c.price_rwf} RWF`}
                  {c.is_published ? "" : " · Draft"}
                  {c.prerequisite_course_id
                    ? ` · needs "${courses.find((x) => x.id === c.prerequisite_course_id)?.title ?? "another course"}" first`
                    : ""}
                </span>
              </span>
              <span className="flex gap-2">
                <button type="button" className={ghost} onClick={() => editCourse(c)}>
                  Edit
                </button>
                <button type="button" className={danger} onClick={() => deleteCourse(c)}>
                  Delete
                </button>
              </span>
            </div>
          ))}
        </div>
        <div className={box}>
          <h3 className="font-semibold">{cEdit ? "Edit course" : "Add a course"}</h3>
          <div>
            <label className="block font-semibold">Course title</label>
            <input className={input} value={cTitle} onChange={(e) => setCTitle(e.target.value)} />
          </div>
          <div>
            <label className="block font-semibold">Description</label>
            <textarea className={input + " h-20"} value={cDesc} onChange={(e) => setCDesc(e.target.value)} />
          </div>
          <div>
            <label className="block font-semibold">Price in RWF (0 = free)</label>
            <input type="number" className={input} value={cPrice} onChange={(e) => setCPrice(e.target.value)} />
          </div>
          <div>
            <label className="block font-semibold">Learners must first complete</label>
            <select className={input} value={cPre} onChange={(e) => setCPre(e.target.value)}>
              <option value="">Nothing (open to everyone)</option>
              {courses
                .filter((c) => c.id !== cEdit)
                .map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.title}
                  </option>
                ))}
            </select>
          </div>
          <label className="flex items-center gap-2">
            <input type="checkbox" checked={cPub} onChange={(e) => setCPub(e.target.checked)} />
            Published (visible to learners)
          </label>
          <div className="flex gap-2">
            <button type="button" className={primary} onClick={saveCourse}>
              {cEdit ? "Update course" : "Save course"}
            </button>
            {cEdit && (
              <button type="button" className={ghost} onClick={resetCourseForm}>
                Cancel
              </button>
            )}
          </div>
        </div>

        <h2 className="mt-10 text-xl font-semibold">Working on course</h2>
        <div className={box}>
          <select className={input} value={courseId} onChange={(e) => setCourseId(e.target.value)}>
            {courses.map((c) => (
              <option key={c.id} value={c.id}>
                {c.title}
              </option>
            ))}
          </select>
          <p className="text-sm text-gray-500">
            Modules, lessons and files below belong to this course.
          </p>
        </div>

        <h2 className="mt-10 text-xl font-semibold">2. Modules</h2>
        <div className="mt-3 space-y-2">
          {modules.map((m) => (
            <div key={m.id} className={row}>
              <span>
                <span className="font-semibold">
                  {m.position}. {m.title}
                </span>
                {m.is_published ? "" : " · Draft"}
              </span>
              <span className="flex gap-2">
                <button
                  type="button"
                  className={ghost}
                  onClick={() => {
                    setMEdit(m.id);
                    setMTitle(m.title);
                    setMDesc(m.description ?? "");
                    setMPos(String(m.position));
                    setMPub(m.is_published);
                  }}
                >
                  Edit
                </button>
                <button type="button" className={danger} onClick={() => deleteModule(m)}>
                  Delete
                </button>
              </span>
            </div>
          ))}
        </div>
        <div className={box}>
          <h3 className="font-semibold">{mEdit ? "Edit module" : "Add a module"}</h3>
          <div>
            <label className="block font-semibold">Module title</label>
            <input className={input} value={mTitle} onChange={(e) => setMTitle(e.target.value)} />
          </div>
          <div>
            <label className="block font-semibold">Description (shown on the course card)</label>
            <textarea className={input + " h-20"} value={mDesc} onChange={(e) => setMDesc(e.target.value)} />
          </div>
          <div>
            <label className="block font-semibold">Order number</label>
            <input type="number" className={input} value={mPos} onChange={(e) => setMPos(e.target.value)} />
          </div>
          <label className="flex items-center gap-2">
            <input type="checkbox" checked={mPub} onChange={(e) => setMPub(e.target.checked)} />
            Published
          </label>
          <div className="flex gap-2">
            <button type="button" className={primary} onClick={saveModule}>
              {mEdit ? "Update module" : "Save module"}
            </button>
            {mEdit && (
              <button type="button" className={ghost} onClick={resetModuleForm}>
                Cancel
              </button>
            )}
          </div>
        </div>

        <h2 className="mt-10 text-xl font-semibold">3. Lessons and exams</h2>
        <div className="mt-3 space-y-4">
          {groups.map((g) =>
            g.items.length === 0 ? null : (
              <div key={g.key}>
                <p className="font-semibold text-gray-700">{g.title}</p>
                <div className="mt-2 space-y-2">
                  {g.items.map((l) => (
                    <div key={l.id} className={row}>
                      <span>
                        {l.position}. {l.title}{" "}
                        <span className="rounded bg-gray-100 px-2 py-1 text-xs text-gray-700">
                          {l.item_type}
                        </span>{" "}
                        <span className="rounded bg-blue-50 px-2 py-1 text-xs text-blue-900">
                          Week {l.release_week}
                        </span>
                        {l.is_published ? "" : " · Draft"}
                      </span>
                      <span className="flex gap-2">
                        <button type="button" className={ghost} onClick={() => editLesson(l)}>
                          Edit
                        </button>
                        <button type="button" className={danger} onClick={() => deleteLesson(l)}>
                          Delete
                        </button>
                      </span>
                    </div>
                  ))}
                </div>
              </div>
            )
          )}
          {lessons.length === 0 && <p className="text-gray-500">No lessons yet.</p>}
        </div>
        <div id="lesson-form" className={box}>
          <h3 className="font-semibold">{lEdit ? "Edit lesson" : "Add a lesson or exam"}</h3>
          <div>
            <label className="block font-semibold">Module</label>
            <select className={input} value={lModule} onChange={(e) => setLModule(e.target.value)}>
              <option value="">No module</option>
              {modules.map((m) => (
                <option key={m.id} value={m.id}>
                  {m.position}. {m.title}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label className="block font-semibold">Type (use exam for the final exam)</label>
            <select className={input} value={lType} onChange={(e) => setLType(e.target.value)}>
              {TYPES.map((t) => (
                <option key={t} value={t}>
                  {t}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label className="block font-semibold">Title</label>
            <input className={input} value={lTitle} onChange={(e) => setLTitle(e.target.value)} />
          </div>
          <div>
            <label className="block font-semibold">Order number</label>
            <input type="number" className={input} value={lPos} onChange={(e) => setLPos(e.target.value)} />
          </div>
          <div>
            <label className="block font-semibold">Opens in week</label>
            <input
              type="number"
              min={1}
              max={52}
              className={input}
              value={lWeek}
              onChange={(e) => setLWeek(e.target.value)}
            />
            <p className="text-sm text-gray-500">
              Week 1 opens when the learner enrolls. Week 2 opens 7 days after their
              enrollment, week 3 after 14 days, and so on.
            </p>
          </div>
          <div>
            <label className="block font-semibold">
              Intro (short text shown above the video or PDF)
            </label>
            <textarea className={input + " h-24"} value={lIntro} onChange={(e) => setLIntro(e.target.value)} />
          </div>
          <div>
            <label className="block font-semibold">YouTube video link</label>
            <input
              className={input}
              value={lVideo}
              onChange={(e) => setLVideo(e.target.value)}
              placeholder="https://www.youtube.com/watch?v=..."
            />
          </div>
          <div>
            <label className="block font-semibold">PDF (slides or reading, up to 20 MB)</label>
            {lSlidesPath && (
              <p className="text-sm text-gray-500">A PDF is already attached. Choose a file to replace it.</p>
            )}
            <input
              key={lFileKey}
              type="file"
              accept=".pdf,application/pdf"
              className="mt-1 w-full"
              onChange={(e) => setLFile(e.target.files?.[0] ?? null)}
            />
          </div>
          <div>
            <label className="block font-semibold">
              Notes for the AI Tutor (it answers only from this text, so paste the text of your PDF or video here)
            </label>
            <textarea className={input + " h-40"} value={lTranscript} onChange={(e) => setLTranscript(e.target.value)} />
          </div>
          <label className="flex items-center gap-2">
            <input type="checkbox" checked={lPub} onChange={(e) => setLPub(e.target.checked)} />
            Published
          </label>
          <div className="flex gap-2">
            <button type="button" className={primary} onClick={saveLesson} disabled={lBusy}>
              {lBusy ? "Saving..." : lEdit ? "Update lesson" : "Save lesson"}
            </button>
            {lEdit && (
              <button type="button" className={ghost} onClick={resetLessonForm}>
                Cancel
              </button>
            )}
          </div>
        </div>

        <h2 className="mt-10 text-xl font-semibold">4. Datasets, notebooks and files</h2>
        <div className="mt-3 space-y-2">
          {resources.map((r) => (
            <div key={r.id} className={row}>
              <span>
                <span className="font-semibold">{r.title}</span>{" "}
                <span className="text-sm text-gray-500">
                  {r.kind} ·{" "}
                  {r.lesson_id
                    ? (lessons.find((l) => l.id === r.lesson_id)?.title ?? "a lesson")
                    : "whole course"}
                </span>
              </span>
              <button type="button" className={danger} onClick={() => deleteResource(r)}>
                Delete
              </button>
            </div>
          ))}
          {resources.length === 0 && <p className="text-gray-500">No files yet.</p>}
        </div>
        <div className={box}>
          <h3 className="font-semibold">Upload a file</h3>
          <div>
            <label className="block font-semibold">Attach to</label>
            <select className={input} value={rLesson} onChange={(e) => setRLesson(e.target.value)}>
              <option value="">Whole course (Datasets page)</option>
              {lessons.map((l) => (
                <option key={l.id} value={l.id}>
                  {l.title}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label className="block font-semibold">Title shown to learners</label>
            <input className={input} value={rTitle} onChange={(e) => setRTitle(e.target.value)} />
          </div>
          <div>
            <label className="block font-semibold">Kind</label>
            <select className={input} value={rKind} onChange={(e) => setRKind(e.target.value)}>
              <option value="dataset">Dataset</option>
              <option value="notebook">Notebook</option>
              <option value="pdf">PDF</option>
              <option value="other">Other</option>
            </select>
          </div>
          <div>
            <label className="block font-semibold">File (up to 50 MB)</label>
            <input
              key={rFileKey}
              type="file"
              className="mt-1 w-full"
              onChange={(e) => setRFile(e.target.files?.[0] ?? null)}
            />
          </div>
          <button type="button" className={primary} onClick={saveResource} disabled={rBusy}>
            {rBusy ? "Uploading..." : "Upload file"}
          </button>
        </div>
      </div>
    </main>
  );
}