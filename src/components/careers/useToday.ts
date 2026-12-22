"use client";

import { useSyncExternalStore } from "react";

const today = () => new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Kolkata" }).format(new Date());
const never = () => () => {};

/**
 * Today's date in India as YYYY-MM-DD. The page is built once and served for
 * weeks, so the browser decides which dates have passed. During the build the
 * value is empty, so nothing counts as past in the HTML.
 */
export const useToday = () => useSyncExternalStore(never, today, () => "");
