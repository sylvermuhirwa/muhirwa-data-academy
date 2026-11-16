export default function Home() {
  return (
    <main className="min-h-screen bg-amber-50 p-6 text-gray-900">
      <div className="mx-auto max-w-3xl">
        <h1 className="text-3xl font-bold">Africa Data Academy</h1>
        <p className="mt-2 text-gray-600">
          Practical data analytics with real African datasets.
        </p>

        <h2 className="mt-8 text-xl font-semibold">
          Lesson 1: Introduction to Excel
        </h2>

        <div className="mt-4 flex aspect-video items-center justify-center rounded-lg bg-black text-white">
          Your video will appear here
        </div>

        <a
          href="#"
          className="mt-4 inline-block rounded bg-amber-600 px-5 py-3 font-semibold text-white"
        >
          Open Slides (PDF)
        </a>

        <div className="mt-8 rounded-lg border bg-white p-4">
          <h3 className="font-semibold">AI Tutor</h3>
          <p className="text-gray-500">Coming soon.</p>
        </div>
      </div>
    </main>
  );
}