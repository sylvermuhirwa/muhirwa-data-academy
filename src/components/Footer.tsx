import Link from "next/link";
import { SITE } from "@/lib/site";

export default function Footer() {
  return (
    <footer className="mt-16 border-t border-slate-200 py-6 text-center text-sm text-gray-600">
      <p>
        {SITE.name} · Built by {SITE.creator} ·{" "}
        <Link href="/contact" className="text-blue-800 underline">
          Help and feedback
        </Link>{" "}
        ·{" "}
        <a
          href={SITE.github}
          target="_blank"
          rel="noopener noreferrer"
          className="text-blue-800 underline"
        >
          View on GitHub
        </a>
      </p>
    </footer>
  );
}