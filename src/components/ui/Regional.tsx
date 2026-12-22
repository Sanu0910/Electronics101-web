import type { ReactNode } from "react";

/*
 * Prices by location (user, 2026-12-22): visitors in India see ₹ prices, everyone else sees US$.
 * The script in app/layout.tsx sets data-region on <html> before first paint, and globals.css
 * hides the other region. Without JavaScript both prices show, so nobody is left without a price.
 * Give every new price both values. A price without a US$ value shows in ₹ to everyone.
 */
export const INDIA = "region-india";
export const ABROAD = "region-abroad";

export function Regional({ india, abroad }: { india: ReactNode; abroad: ReactNode }) {
  return (
    <>
      <span className={INDIA}>{india}</span>
      <span className={ABROAD}>{abroad}</span>
    </>
  );
}
