import { SITE } from "@/lib/site";

export default function Footer() {
  return (
    <footer className="mt-16 border-t border-amber-200 py-6 text-center text-sm text-gray-600">
      <p>
        {SITE.name} · Built by {SITE.creator} ·{" "}
        <a
          href={SITE.github}
          target="_blank"
          rel="noopener noreferrer"
          className="text-amber-700 underline"
        >
          View on GitHub
        </a>
      </p>
    </footer>
  );
}