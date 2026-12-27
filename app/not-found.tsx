import type { Metadata } from "next";
import Link from "next/link";

export const metadata: Metadata = { title: "Nothing on this shelf, Krimsel" };

export default function NotFound() {
  return (
    <main className="lost">
      <svg viewBox="0 0 320 250" aria-hidden="true">
        <path d="M42 200 34 246M278 200l8 46" stroke="#c99659" strokeWidth="10" strokeLinecap="round" />
        <rect x="8" y="8" width="304" height="196" rx="34" fill="#c93a22" />
        <rect x="20" y="20" width="280" height="172" rx="24" fill="#7d2115" />
        <path d="M20 150h280v18a24 24 0 0 1-24 24H44a24 24 0 0 1-24-24z" fill="#a52d1b" />
        <path d="M172 174v-50l-3-22 20 13h26l20-13-3 22v50z" fill="#3b2f2e" />
        <ellipse cx="190" cy="138" rx="6" ry="8" fill="#efc765" />
        <ellipse cx="214" cy="138" rx="6" ry="8" fill="#efc765" />
        <path d="M190 132v12M214 132v12" stroke="#140c0c" strokeWidth="3" strokeLinecap="round" />
      </svg>
      <h1>Only the cat</h1>
      <p>This page does not exist.</p>
      <Link href="/">Build a shelf</Link>
    </main>
  );
}
