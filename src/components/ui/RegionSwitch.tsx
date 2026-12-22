"use client";

import { ABROAD, INDIA } from "./Regional";

/** The location is a guess from the device time zone. This lets the visitor correct it, on every page. */
export function RegionSwitch({ className = "" }: { className?: string }) {
  const choose = (region: "in" | "abroad") => {
    document.documentElement.dataset.region = region;
    try {
      localStorage.setItem("e101-region", region);
    } catch {}
  };
  const style = "text-sm text-muted underline transition-colors hover:text-accent";
  return (
    <p className={className}>
      <button type="button" onClick={() => choose("abroad")} className={`${INDIA} ${style}`}>
        Paying from another country?
      </button>
      <button type="button" onClick={() => choose("in")} className={`${ABROAD} ${style}`}>
        Paying from India?
      </button>
    </p>
  );
}
