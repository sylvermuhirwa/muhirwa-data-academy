import { Suspense } from "react";

export default function CourseLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <Suspense
      fallback={<p className="p-6 text-gray-500">Loading...</p>}
    >
      {children}
    </Suspense>
  );
}