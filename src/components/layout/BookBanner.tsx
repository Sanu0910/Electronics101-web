import Link from "next/link";
import { Regional } from "@/components/ui/Regional";

/**
 * Site-wide strip for the Signals & Systems book (user, 2026-11-25; pre-order until 10 Dec).
 * 2026-12-12: complete book out, launch offer ₹249 until 31 Dec (OFFER_UNTIL in app/book/page.tsx), then ₹499.
 */
export function BookBanner() {
  return (
    <div className="bg-accent text-accent-fg">
      <Link
        href="/book"
        className="mx-auto flex max-w-[90rem] flex-wrap items-center justify-center gap-x-2 px-4 py-2 text-center text-sm font-semibold safe-x hover:underline"
      >
        <span>New: Signals &amp; Systems book for GATE</span>
        <span aria-hidden="true">·</span>
        <span>Complete book out now</span>
        <span aria-hidden="true">·</span>
        <Regional india={<>Launch offer ₹249 until 31 Dec &rarr;</>} abroad={<>US$12.99 &rarr;</>} />
      </Link>
    </div>
  );
}
