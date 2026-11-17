"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { supabase } from "@/lib/supabase";

type CourseRow = { id: string; title: string };
type ModuleRow = { id: string; title: string; position: number };
type LessonRow = { id: string; title: string };

function safeName(name: string) {
  return name.replace(/[^a-zA-Z0-9._-]/g, "_");
}

export default function InstructorPage() {
  const [status, setStatus] = useState<"loading" | "denied" | "ok">("loading");
  const [courses, setCourses] = useState<CourseRow[]>([]);
  const [modules, setModules] = useState<ModuleRow[]>([]);
  const [lessons, setLessons] = useState<LessonRow[]>([]);
  const [courseId, setCourseId] = useState("");

  // new course
  const [courseTitle, setCourseTitle] = useState("");
  const [courseDescription, setCourseDescription] = useState("");
  const [coursePrice, setCoursePrice] = useState("0");
  const [coursePublished, setCoursePublished] = useState(true);
  const [courseMessage, setCourseMessage] = useState("");

  // new module
  const [moduleTitle, setModuleTitle] = useState("");
  const [modulePosition, setModulePosition] = useState("1");
  const [modulePublished, setModulePublished] = useState(true);
  const [moduleMessage, setModuleMessage] = useState("");

  // new lesson
  const [moduleId, setModuleId] = useState("");
  const [itemType, setItemType] = useState("video");
  const [lessonTitle, setLessonTitle] = useState("");
  const [position, setPosition] = useState("1");
  const [videoUrl, setVideoUrl] = useState("");
  const [slidesFile, setSlidesFile] = useState<File | null>(null);
  const [slidesKey, setSlidesKey] = useState(0);
  const [transcript, setTranscript] = useState("");
  const [isFree, setIsFree] = useState(false);
  const [lessonPublished, setLessonPublished] = useState(true);
  const [lessonMessage, setLessonMessage] = useState("");
  const [savingLesson, setSavingLesson] = useState(false);

  // new resource
  const [resourceLessonId, setResourceLessonId] = useState("");
  const [resourceTitle, setResourceTitle] = useState("");
  const [resourceKind, setResourceKind] = useState("dataset");
  const [resourceFile, setResourceFile] = useState<File | null>(null);
  const [resourceKey, setResourceKey] = useState(0);
  const [resourceMessage, setResourceMessage] = useState("");
  const [savingResource, setSavingResource] = useState(false);

  async function loadCourses() {
    const { data } = await supabase
      .from("courses")
      .select("id, title")
      .order("created_at");
    const list = data ?? [];
    setCourses(list);
    setCourseId((prev) =>
      list.some((c) => c.id === prev) ? prev : (list[0]?.id ?? "")
    );
  }

  async function loadCourseContent(id: string) {
    const { data: m } = await supabase
      .from("modules")
      .select("id, title, position")
      .eq("course_id", id)
      .order("position");
    const { data: l } = await supabase
      .from("lessons")
      .select("id, title")
      .eq("course_id", id)
      .order("position");
    const moduleList = m ?? [];
    setModules(moduleList);
    setLessons(l ?? []);
    setModuleId((prev) =>
      moduleList.some((x) => x.id === prev) ? prev : (moduleList[0]?.id ?? "")
    );
    setResourceLessonId("");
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
      } else {
        setStatus("denied");
      }
    }
    check();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    if (courseId) loadCourseContent(courseId);
  }, [courseId]);

  async function addCourse() {
    setCourseMessage("");
    if (!courseTitle.trim()) {
      setCourseMessage("Please enter a course title.");
      return;
    }
    const { error } = await supabase.from("courses").insert({
      title: courseTitle.trim(),
      description: courseDescription.trim(),
      price_rwf: parseInt(coursePrice) || 0,
      is_published: coursePublished,
    });
    if (error) {
      setCourseMessage("Error: " + error.message);
    } else {
      setCourseMessage("Course saved.");
      setCourseTitle("");
      setCourseDescription("");
      setCoursePrice("0");
      loadCourses();
    }
  }

  async function addModule() {
    setModuleMessage("");
    if (!courseId) {
      setModuleMessage("Please choose a course first.");
      return;
    }
    if (!moduleTitle.trim()) {
      setModuleMessage("Please enter a module title.");
      return;
    }
    const { error } = await supabase.from("modules").insert({
      course_id: courseId,
      title: moduleTitle.trim(),
      position: parseInt(modulePosition) || 1,
      is_published: modulePublished,
    });
    if (error) {
      setModuleMessage("Error: " + error.message);
    } else {
      setModuleMessage("Module saved.");
      setModuleTitle("");
      setModulePosition(String((parseInt(modulePosition) || 1) + 1));
      loadCourseContent(courseId);
    }
  }

  async function addLesson() {
    setLessonMessage("");
    if (!courseId) {
      setLessonMessage("Please choose a course first.");
      return;
    }
    if (!lessonTitle.trim()) {
      setLessonMessage("Please enter a lesson title.");
      return;
    }
    if (slidesFile) {
      if (slidesFile.type !== "application/pdf") {
        setLessonMessage("Slides must be a PDF file.");
        return;
      }
      if (slidesFile.size > 20 * 1024 * 1024) {
        setLessonMessage("The PDF is larger than 20 MB.");
        return;
      }
    }

    setSavingLesson(true);
    let slidesPath: string | null = null;

    if (slidesFile) {
      const path = `${courseId}/${Date.now()}.pdf`;
      const { error: uploadError } = await supabase.storage
        .from("slides")
        .upload(path, slidesFile, { contentType: "application/pdf" });
      if (uploadError) {
        setSavingLesson(false);
        setLessonMessage("Upload error: " + uploadError.message);
        return;
      }
      slidesPath = path;
    }

    const { error } = await supabase.from("lessons").insert({
      course_id: courseId,
      module_id: moduleId || null,
      item_type: itemType,
      title: lessonTitle.trim(),
      position: parseInt(position) || 1,
      video_url: videoUrl.trim() || null,
      slides_path: slidesPath,
      transcript: transcript.trim() || null,
      is_free: isFree,
      is_published: lessonPublished,
    });
    setSavingLesson(false);

    if (error) {
      setLessonMessage("Error: " + error.message);
    } else {
      setLessonMessage("Lesson saved.");
      setLessonTitle("");
      setVideoUrl("");
      setTranscript("");
      setSlidesFile(null);
      setSlidesKey(slidesKey + 1);
      setPosition(String((parseInt(position) || 1) + 1));
      loadCourseContent(courseId);
    }
  }

  async function addResource() {
    setResourceMessage("");
    if (!courseId) {
      setResourceMessage("Please choose a course first.");
      return;
    }
    if (!resourceTitle.trim()) {
      setResourceMessage("Please enter a title.");
      return;
    }
    if (!resourceFile) {
      setResourceMessage("Please choose a file.");
      return;
    }
    if (resourceFile.size > 50 * 1024 * 1024) {
      setResourceMessage("The file is larger than 50 MB.");
      return;
    }

    setSavingResource(true);
    const path = `${courseId}/${Date.now()}-${safeName(resourceFile.name)}`;
    const { error: uploadError } = await supabase.storage
      .from("resources")
      .upload(path, resourceFile);
    if (uploadError) {
      setSavingResource(false);
      setResourceMessage("Upload error: " + uploadError.message);
      return;
    }

    const { error } = await supabase.from("resources").insert({
      course_id: courseId,
      lesson_id: resourceLessonId || null,
      title: resourceTitle.trim(),
      kind: resourceKind,
      file_path: path,
    });
    setSavingResource(false);

    if (error) {
      setResourceMessage("Error: " + error.message);
    } else {
      setResourceMessage("File saved.");
      setResourceTitle("");
      setResourceFile(null);
      setResourceKey(resourceKey + 1);
    }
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

  const box = "mt-3 space-y-4 rounded-lg border bg-white p-6";
  const input = "mt-1 w-full rounded border p-2";
  const button =
    "rounded bg-amber-600 px-5 py-3 font-semibold text-white disabled:opacity-50";

  return (
    <main className="min-h-screen bg-slate-50 p-6 text-gray-900">
      <div className="mx-auto max-w-2xl">
        <Link href="/" className="text-amber-700 underline">
          ← Home
        </Link>
        <h1 className="mt-4 text-3xl font-bold">Instructor Dashboard</h1>
        <Link
          href="/instructor/quiz"
          className="mt-3 inline-block rounded border border-amber-600 px-4 py-2 font-semibold text-amber-700"
        >
          Add quiz questions
        </Link>

        <h2 className="mt-8 text-xl font-semibold">1. Add a course</h2>
        <div className={box}>
          <div>
            <label className="block font-semibold">Course title</label>
            <input
              value={courseTitle}
              onChange={(e) => setCourseTitle(e.target.value)}
              className={input}
              placeholder="Data Analytics"
            />
          </div>
          <div>
            <label className="block font-semibold">Description</label>
            <textarea
              value={courseDescription}
              onChange={(e) => setCourseDescription(e.target.value)}
              className={input + " h-24"}
            />
          </div>
          <div>
            <label className="block font-semibold">Price in RWF (0 = free)</label>
            <input
              type="number"
              value={coursePrice}
              onChange={(e) => setCoursePrice(e.target.value)}
              className={input}
            />
          </div>
          <label className="flex items-center gap-2">
            <input
              type="checkbox"
              checked={coursePublished}
              onChange={(e) => setCoursePublished(e.target.checked)}
            />
            Published (visible to learners)
          </label>
          {courseMessage && <p className="text-amber-800">{courseMessage}</p>}
          <button type="button" onClick={addCourse} className={button}>
            Save course
          </button>
        </div>

        <h2 className="mt-10 text-xl font-semibold">Working on course</h2>
        <div className={box}>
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
          <p className="text-sm text-gray-500">
            The modules, lessons and files below are added to this course.
          </p>
        </div>

        <h2 className="mt-10 text-xl font-semibold">2. Add a module</h2>
        <div className={box}>
          <div>
            <label className="block font-semibold">Module title</label>
            <input
              value={moduleTitle}
              onChange={(e) => setModuleTitle(e.target.value)}
              className={input}
              placeholder="Introduction to Data"
            />
          </div>
          <div>
            <label className="block font-semibold">Order number</label>
            <input
              type="number"
              value={modulePosition}
              onChange={(e) => setModulePosition(e.target.value)}
              className={input}
            />
          </div>
          <label className="flex items-center gap-2">
            <input
              type="checkbox"
              checked={modulePublished}
              onChange={(e) => setModulePublished(e.target.checked)}
            />
            Published (visible to learners)
          </label>
          {moduleMessage && <p className="text-amber-800">{moduleMessage}</p>}
          <button type="button" onClick={addModule} className={button}>
            Save module
          </button>
        </div>

        <h2 className="mt-10 text-xl font-semibold">3. Add a lesson or item</h2>
        <div className={box}>
          <div>
            <label className="block font-semibold">Module</label>
            <select
              value={moduleId}
              onChange={(e) => setModuleId(e.target.value)}
              className={input}
            >
              <option value="">No module</option>
              {modules.map((m) => (
                <option key={m.id} value={m.id}>
                  {m.position}. {m.title}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label className="block font-semibold">Type</label>
            <select
              value={itemType}
              onChange={(e) => setItemType(e.target.value)}
              className={input}
            >
              <option value="video">Video</option>
              <option value="slides">Slides</option>
              <option value="reading">Reading</option>
              <option value="exercise">Exercise</option>
              <option value="quiz">Quiz</option>
            </select>
          </div>
          <div>
            <label className="block font-semibold">Title</label>
            <input
              value={lessonTitle}
              onChange={(e) => setLessonTitle(e.target.value)}
              className={input}
              placeholder="1.1 What is data?"
            />
          </div>
          <div>
            <label className="block font-semibold">Order number</label>
            <input
              type="number"
              value={position}
              onChange={(e) => setPosition(e.target.value)}
              className={input}
            />
          </div>
          <div>
            <label className="block font-semibold">YouTube video link</label>
            <input
              value={videoUrl}
              onChange={(e) => setVideoUrl(e.target.value)}
              className={input}
              placeholder="https://www.youtube.com/watch?v=..."
            />
          </div>
          <div>
            <label className="block font-semibold">Slides (PDF, up to 20 MB)</label>
            <input
              key={slidesKey}
              type="file"
              accept=".pdf,application/pdf"
              onChange={(e) => setSlidesFile(e.target.files?.[0] ?? null)}
              className="mt-1 w-full"
            />
          </div>
          <div>
            <label className="block font-semibold">
              Transcript, notes or instructions (also used by the AI Tutor)
            </label>
            <textarea
              value={transcript}
              onChange={(e) => setTranscript(e.target.value)}
              className={input + " h-40"}
            />
          </div>
          <label className="flex items-center gap-2">
            <input
              type="checkbox"
              checked={isFree}
              onChange={(e) => setIsFree(e.target.checked)}
            />
            Free preview
          </label>
          <label className="flex items-center gap-2">
            <input
              type="checkbox"
              checked={lessonPublished}
              onChange={(e) => setLessonPublished(e.target.checked)}
            />
            Published (visible to learners)
          </label>
          {lessonMessage && <p className="text-amber-800">{lessonMessage}</p>}
          <button
            type="button"
            onClick={addLesson}
            disabled={savingLesson}
            className={button}
          >
            {savingLesson ? "Saving..." : "Save lesson"}
          </button>
        </div>

        <h2 className="mt-10 text-xl font-semibold">
          4. Upload a dataset, notebook or PDF
        </h2>
        <div className={box}>
          <div>
            <label className="block font-semibold">Attach to</label>
            <select
              value={resourceLessonId}
              onChange={(e) => setResourceLessonId(e.target.value)}
              className={input}
            >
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
            <input
              value={resourceTitle}
              onChange={(e) => setResourceTitle(e.target.value)}
              className={input}
              placeholder="Rwanda mobile money transactions (CSV)"
            />
          </div>
          <div>
            <label className="block font-semibold">Kind</label>
            <select
              value={resourceKind}
              onChange={(e) => setResourceKind(e.target.value)}
              className={input}
            >
              <option value="dataset">Dataset</option>
              <option value="notebook">Notebook</option>
              <option value="pdf">PDF</option>
              <option value="other">Other</option>
            </select>
          </div>
          <div>
            <label className="block font-semibold">File (up to 50 MB)</label>
            <input
              key={resourceKey}
              type="file"
              onChange={(e) => setResourceFile(e.target.files?.[0] ?? null)}
              className="mt-1 w-full"
            />
          </div>
          {resourceMessage && <p className="text-amber-800">{resourceMessage}</p>}
          <button
            type="button"
            onClick={addResource}
            disabled={savingResource}
            className={button}
          >
            {savingResource ? "Uploading..." : "Upload file"}
          </button>
        </div>
      </div>
    </main>
  );
}