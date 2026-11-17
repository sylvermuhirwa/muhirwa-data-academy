import { Suspense } from "react";
import Link from "next/link";
import { supabase } from "@/lib/supabase";
import AuthBar from "@/components/AuthBar";

async function CourseList() {
  const { data: courses, error } = await supabase
    .from("courses")
    .select("id, title, description, price_rwf")
    .eq("is_published", true);

  if (error) {
    return <p className="text-red-600">Could not load courses: {error.message}</p>;
  }

  if (!courses || courses.length === 0) {
    return <p className="text-gray-500">No courses yet.</p>;
  }

  return (
    <div className="mt-6 space-y-4">
      {courses.map((course) => (
        <Link
          key={course.id}
          href={`/courses/${course.id}`}
          className="block rounded-lg border bg-white p-5 hover:border-amber-600"
        >
          <h2 className="text-xl font-semibold">{course.title}</h2>
          <p className="mt-1 text-gray-600">{course.description}</p>
          <p className="mt-3 font-semibold text-amber-700">
            {course.price_rwf === 0 ? "Free" : `${course.price_rwf} RWF`}
          </p>
        </Link>
      ))}
    </div>
  );
}

export default function Home() {
  return (
    <main className="min-h-screen bg-amber-50 p-6 text-gray-900">
      <div className="mx-auto max-w-3xl">
        <AuthBar />
        <h1 className="mt-2 text-3xl font-bold">Africa Data Academy</h1>
        <p className="mt-2 text-gray-600">
          Practical data analytics with real African datasets.
        </p>

        <h2 className="mt-8 text-2xl font-semibold">Courses</h2>
        <Suspense fallback={<p className="mt-4 text-gray-500">Loading courses...</p>}>
          <CourseList />
        </Suspense>
      </div>
    </main>
  );
}