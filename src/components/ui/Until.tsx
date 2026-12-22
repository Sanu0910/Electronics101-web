"use client";

import type { ReactNode } from "react";
import { useToday } from "@/components/careers/useToday";

/**
 * Shows `children` before `day` (YYYY-MM-DD, India) and `after` from that day on.
 * The site is static, so the browser makes the switch. Without `day` nothing changes.
 */
export function Until({ day, after = null, children }: { day?: string; after?: ReactNode; children: ReactNode }) {
  const today = useToday();
  return day && today && today >= day ? after : children;
}
