import Link from "next/link";
import { Regional } from "@/components/ui/Regional";

/**
 * Site-wide strip for the newest book (user, 2026-11-25). 2026-12-24: Power Electronics, complete book out.
 * Before that it showed the Signals & Systems launch offer (₹249 until 31 Dec), which stays on /book.
 */
export function BookBanner() {
  return (
    <div className="bg-accent text-accent-fg">
      <Link
        href="/book/power-electronics"
        className="mx-auto flex max-w-[90rem] flex-wrap items-center justify-center gap-x-2 px-4 py-2 text-center text-sm font-semibold safe-x hover:underline"
      >
        <span>New: Power Electronics book for GATE EE</span>
        <span aria-hidden="true">·</span>
        <span>Complete book out now</span>
        <span aria-hidden="true">·</span>
        <Regional india={<>₹229 &rarr;</>} abroad={<>US$7.99 &rarr;</>} />
      </Link>
    </div>
  );
}
