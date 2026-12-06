"use client";
import Link from "next/link";
import { SITE } from "@/lib/site";

export default function Footer() {
  return (
    <footer className="mt-16 border-t border-slate-200 py-6 text-center text-sm text-gray-600">
      <p>
        © {new Date().getFullYear()} {SITE.name}
      </p>
      <p className="mt-2 space-x-3">
        <Link href="/faq" className="text-blue-800 underline">
          FAQ
        </Link>
        <Link href="/contact" className="text-blue-800 underline">
          Help and feedback
        </Link>
        <Link href="/privacy" className="text-blue-800 underline">
          Privacy
        </Link>
        <Link href="/terms" className="text-blue-800 underline">
          Terms
        </Link>
      </p>
    </footer>
  );
}