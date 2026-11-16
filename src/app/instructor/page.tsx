export default function InstructorPage() {
  return (
    <main className="min-h-screen bg-slate-50 p-6 text-gray-900">
      <div className="mx-auto max-w-2xl">
        <h1 className="text-3xl font-bold">Instructor Dashboard</h1>
        <p className="mt-2 text-gray-600">Add a new lesson for learners.</p>

        <div className="mt-6 space-y-4 rounded-lg border bg-white p-6">
          <div>
            <label className="block font-semibold">Lesson title</label>
            <input
              className="mt-1 w-full rounded border p-2"
              placeholder="Lesson 1: Introduction to Excel"
            />
          </div>

          <div>
            <label className="block font-semibold">YouTube video link</label>
            <input
              className="mt-1 w-full rounded border p-2"
              placeholder="https://www.youtube.com/watch?v=..."
            />
          </div>

          <div>
            <label className="block font-semibold">Slides (PDF)</label>
            <input type="file" accept=".pdf" className="mt-1 w-full" />
          </div>

          <div>
            <label className="block font-semibold">
              Transcript and notes (for the AI Tutor)
            </label>
            <textarea
              className="mt-1 h-40 w-full rounded border p-2"
              placeholder="Paste your video transcript and slide notes here"
            />
          </div>

          <label className="flex items-center gap-2">
            <input type="checkbox" />
            Free preview lesson
          </label>

          <button
            type="button"
            className="rounded bg-amber-600 px-5 py-3 font-semibold text-white"
          >
            Save Lesson (not connected yet)
          </button>
        </div>
      </div>
    </main>
  );
}