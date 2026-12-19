/**
 * Insider Network topics. The ids must match the worker
 * (infrastructure/new-services/insider/src/topics.js), which rejects any other id.
 */
export const INSIDER_API = "https://e101-insider.sanuroybhs.workers.dev/subscribe";

export type Topic = { id: string; label: string; icon: string };

export const TOPICS: Topic[] = [
  { id: "rf", label: "RF & Microwave Engineering", icon: "M2 12c2-6 4-6 6 0s4 6 6 0 4-6 6 0M2 19h20" },
  {
    id: "antenna",
    label: "Antenna Design & Simulation",
    icon: "M12 10v12M8 22h8M7.8 5.8a6 6 0 0 0 0 8.4M16.2 5.8a6 6 0 0 1 0 8.4M4.9 2.9a10 10 0 0 0 0 14.2M19.1 2.9a10 10 0 0 1 0 14.2",
  },
  { id: "courses", label: "Online Courses", icon: "M3 4h18v12H3zM8 21h8M12 16v5M10 7.5l4.5 2.5-4.5 2.5z" },
  {
    id: "workshops",
    label: "Live Workshops & Training",
    icon: "M12 10a2 2 0 1 0 0 4 2 2 0 1 0 0-4M7.5 7.5a6.5 6.5 0 0 0 0 9M16.5 7.5a6.5 6.5 0 0 1 0 9M4.6 4.6a10.5 10.5 0 0 0 0 14.8M19.4 4.6a10.5 10.5 0 0 1 0 14.8",
  },
  {
    id: "tools",
    label: "Free Engineering Tools",
    icon: "M14.7 6.3a4 4 0 0 0-5.4 5.4L3 18l3 3 6.3-6.3a4 4 0 0 0 5.4-5.4l-2.5 2.5-2.4-.6-.6-2.4z",
  },
  {
    id: "books",
    label: "Technical Books & Resources",
    icon: "M4 4h6a2 2 0 0 1 2 2v14a2 2 0 0 0-2-2H4zM20 4h-6a2 2 0 0 0-2 2v14a2 2 0 0 1 2-2h6z",
  },
  {
    id: "research",
    label: "Research & Engineering Projects",
    icon: "M9 3h6M10 3v6l-5 9a2 2 0 0 0 1.7 3h10.6a2 2 0 0 0 1.7-3l-5-9V3M7.5 15h9",
  },
  {
    id: "pcb",
    label: "PCB Design & Electronics",
    icon: "M7 7h10v10H7zM10 3v4M14 3v4M10 17v4M14 17v4M3 10h4M3 14h4M17 10h4M17 14h4",
  },
];

/** Browser memory: closed -> hidden 7 days; subscribed -> never again. */
const KEY = "e101-insider";
const WEEK = 7 * 24 * 3600e3;

type Memory = { hiddenUntil?: number; subscribed?: boolean };

const read = (): Memory => {
  try {
    return JSON.parse(localStorage.getItem(KEY) || "{}") as Memory;
  } catch {
    return {};
  }
};
const write = (m: Memory) => {
  try {
    localStorage.setItem(KEY, JSON.stringify({ ...read(), ...m }));
  } catch {
    /* private mode: the popup may show again, nothing breaks */
  }
};

export const insiderMemory = {
  shouldShow: () => {
    const m = read();
    return !m.subscribed && !(m.hiddenUntil && m.hiddenUntil > Date.now());
  },
  dismiss: () => write({ hiddenUntil: Date.now() + WEEK }),
  subscribed: () => write({ subscribed: true }),
};
