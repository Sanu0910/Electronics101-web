"use client";

import { useEffect, useState } from "react";
import dynamic from "next/dynamic";
import { usePathname } from "next/navigation";
import { insiderMemory } from "./topics";

const InsiderPopup = dynamic(() => import("./InsiderPopup"), { ssr: false });

/** Seconds on the site before the popup opens. */
const DELAY_MS = 10_000;
/** No popup on these pages: the subscribe page itself, the paid/private areas, the career registration and the workshop interest form. */
const SKIP = ["/insider", "/recordings", "/survey", "/rf-career-connect", "/workshops/interest"];
const SEEN = "e101-insider-seen";

/**
 * Waits, then loads the popup code. Shows at most once per browser visit (tab session),
 * never after a subscription, and not for 7 days after it was closed.
 */
export function InsiderLoader() {
  const path = usePathname() || "/";
  const [open, setOpen] = useState(false);
  const skip = SKIP.some((p) => path === p || path.startsWith(p + "/"));

  useEffect(() => {
    if (open || skip) return;
    let seen = false;
    try {
      seen = sessionStorage.getItem(SEEN) === "1";
    } catch {}
    if (seen || !insiderMemory.shouldShow()) return;
    const id = setTimeout(() => {
      if (!insiderMemory.shouldShow()) return;
      try {
        sessionStorage.setItem(SEEN, "1");
      } catch {}
      setOpen(true);
    }, DELAY_MS);
    return () => clearTimeout(id);
  }, [open, skip]);

  return open ? <InsiderPopup onClose={() => setOpen(false)} /> : null;
}
