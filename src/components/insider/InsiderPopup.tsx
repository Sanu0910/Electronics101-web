"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { usePathname } from "next/navigation";
import { InsiderForm } from "./InsiderForm";
import { TOPICS, insiderMemory } from "./topics";

/** Step 1 closes by itself after this long without interaction. */
const AUTO_CLOSE_MS = 20_000;
const TICK = 100;

/**
 * The Insider Network popup: intro → topics + email → done.
 * Loaded lazily by InsiderLoader, so none of this ships with the first page load.
 */
export default function InsiderPopup({ onClose }: { onClose: () => void }) {
  const page = usePathname() || "/";
  const [stage, setStage] = useState<"intro" | "form" | "done">("intro");
  const [chosen, setChosen] = useState<string[]>([]);
  const [left, setLeft] = useState(AUTO_CLOSE_MS);
  const [hovered, setHovered] = useState(false);
  const [engaged, setEngaged] = useState(false); // clicked or typed inside: no auto close any more
  const box = useRef<HTMLDivElement>(null);

  const close = useCallback(() => {
    if (stage !== "done") insiderMemory.dismiss();
    onClose();
  }, [stage, onClose]);

  // Auto close: counts down only on step 1, pauses while the mouse is over it, stops for good on a click or key.
  const counting = stage === "intro" && !engaged && !hovered;
  useEffect(() => {
    if (!counting) return;
    const id = setInterval(() => setLeft((l) => Math.max(0, l - TICK)), TICK);
    return () => clearInterval(id);
  }, [counting]);
  useEffect(() => {
    if (left === 0) close();
  }, [left, close]);

  // Focus: move into the dialog, trap Tab, Esc closes, give focus back on close. Lock page scroll.
  useEffect(() => {
    const before = document.activeElement as HTMLElement | null;
    const overflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.body.style.overflow = overflow;
      before?.focus?.();
    };
  }, []);
  useEffect(() => {
    box.current?.querySelector<HTMLElement>("[data-autofocus]")?.focus();
  }, [stage]);
  // Esc closes even when focus has left the dialog (e.g. the clicked button unmounted).
  useEffect(() => {
    const onEsc = (e: KeyboardEvent) => e.key === "Escape" && close();
    document.addEventListener("keydown", onEsc);
    return () => document.removeEventListener("keydown", onEsc);
  }, [close]);
  const onKeyDown = (e: React.KeyboardEvent) => {
    if (e.key !== "Tab" || !box.current) return;
    const f = [...box.current.querySelectorAll<HTMLElement>("button, a[href], input:not([tabindex='-1'])")].filter((el) => !el.hasAttribute("disabled"));
    if (!f.length) return;
    const first = f[0], last = f[f.length - 1];
    if (e.shiftKey && document.activeElement === first) {
      e.preventDefault();
      last.focus();
    } else if (!e.shiftKey && document.activeElement === last) {
      e.preventDefault();
      first.focus();
    }
  };

  const closeBtn = (
    <button
      type="button"
      aria-label="Close"
      onClick={close}
      className="absolute right-3.5 top-3.5 z-10 grid size-11 place-items-center rounded-xl border border-white/12 bg-ink-950/60 text-mist-300 transition-colors hover:border-signal-400/60 hover:text-white"
    >
      <svg aria-hidden="true" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round">
        <path d="M6 6l12 12M18 6L6 18" />
      </svg>
    </button>
  );

  const panel =
    "insider-rise pointer-events-auto relative max-h-[calc(100dvh-2rem)] w-full overflow-y-auto rounded-[1.25rem] border border-white/12 bg-[linear-gradient(180deg,rgb(20_32_51/0.94),rgb(11_17_32/0.97))] text-white shadow-[0_30px_80px_rgb(0_0_0/0.6),0_0_0_1px_rgb(34_211_238/0.08)]";

  return (
    <div
      className="insider-fade fixed inset-0 z-[100] flex items-end justify-center bg-ink-950/70 p-4 backdrop-blur-sm sm:items-center"
      // Not on the form: a tap outside (e.g. to hide the phone keyboard) must not lose what they typed.
      onMouseDown={(e) => e.target === e.currentTarget && stage !== "form" && close()}
    >
      <div
        ref={box}
        role="dialog"
        aria-modal="true"
        aria-labelledby="insider-title"
        onKeyDown={(e) => {
          setEngaged(true); // any key, Tab included: a keyboard user is reading
          onKeyDown(e);
        }}
        onPointerDown={() => setEngaged(true)}
        onMouseEnter={() => setHovered(true)}
        onMouseLeave={() => setHovered(false)}
        className="pointer-events-none flex w-full justify-center font-sans"
      >
        {stage === "intro" && (
          <div key="intro" className={`${panel} max-w-[34rem] overflow-hidden`}>
            <svg aria-hidden="true" className="pointer-events-none absolute inset-x-0 top-0 h-[150px] w-full" viewBox="0 0 540 150" preserveAspectRatio="none" fill="none">
              <path d="M0 40H120L150 70H300L320 50H540" stroke="rgb(34 211 238 / .14)" strokeWidth="1.2" />
              <path d="M0 110H70L100 80H210L240 110H540" stroke="rgb(59 130 246 / .14)" strokeWidth="1.2" />
              <path className="insider-pulse" d="M0 40H120L150 70H300L320 50H540" stroke="#22D3EE" strokeWidth="1.6" strokeLinecap="round" />
              <path className="insider-pulse insider-pulse-2" d="M0 110H70L100 80H210L240 110H540" stroke="#3B82F6" strokeWidth="1.6" strokeLinecap="round" />
              <circle cx="150" cy="70" r="3" fill="#22D3EE" />
              <circle cx="320" cy="50" r="3" fill="#22D3EE" />
              <circle cx="240" cy="110" r="3" fill="#3B82F6" />
            </svg>
            {closeBtn}
            <div className="relative flex flex-col gap-[1.125rem] px-7 pb-9 pt-[8.5rem] sm:px-11 sm:pb-10 sm:pt-[9.375rem]">
              <p className="flex items-center gap-2.5 font-mono text-xs tracking-[0.14em] text-signal-400">
                <span className="insider-blink size-2 rounded-full bg-signal-400 shadow-[0_0_12px_#22D3EE]" />
                ELECTRONICS 101 · INSIDER NETWORK
              </p>
              <h2 id="insider-title" className="text-[2rem] font-bold leading-tight tracking-tight sm:text-[2.5rem]">
                Stay ahead of the circuit.
              </h2>
              <p className="text-base font-light leading-relaxed text-mist-400">
                Discover new engineering workshops, practical RF resources, free tools and learning opportunities. Get the important updates
                directly in your inbox.
              </p>
              <button
                type="button"
                data-autofocus
                onClick={() => setStage("form")}
                className="insider-cta mt-2 h-[3.375rem] rounded-xl bg-signal-400 font-mono text-sm font-semibold tracking-[0.08em] text-ink-950"
              >
                EXPLORE THE INSIDER NETWORK →
              </button>
              <p className="text-center text-xs text-mist-400">No spam. Unsubscribe anytime.</p>
            </div>
            {!engaged && (
              <div aria-hidden="true" className="h-[3px] bg-white/5">
                <div
                  className="h-[3px] origin-left bg-[linear-gradient(90deg,#3B82F6,#22D3EE)] transition-transform duration-100 ease-linear"
                  style={{ transform: `scaleX(${left / AUTO_CLOSE_MS})` }}
                />
              </div>
            )}
          </div>
        )}

        {stage === "form" && (
          <div key="form" tabIndex={-1} data-autofocus className={`${panel} max-w-[48.75rem] px-5 py-8 outline-none sm:px-10 sm:py-9`}>
            {closeBtn}
            <div className="mb-5 flex flex-col gap-2 pr-12">
              <p className="font-mono text-xs tracking-[0.14em] text-signal-400">STEP 2 OF 2 · CHOOSE YOUR TOPICS</p>
              <h2 id="insider-title" className="text-2xl font-bold sm:text-[1.875rem]">
                Choose your signals.
              </h2>
              <p className="text-sm text-mist-400">Pick the topics you want to hear about. You only get emails for these.</p>
            </div>
            <InsiderForm
              page={page}
              onDone={(c) => {
                setChosen(c);
                setStage("done");
              }}
            />
          </div>
        )}

        {stage === "done" && (
          <div key="done" className={`${panel} flex max-w-[32.5rem] flex-col items-center gap-4 border-signal-400/30 px-8 py-11 text-center sm:px-11`}>
            <svg aria-hidden="true" width="84" height="84" viewBox="0 0 84 84" fill="none">
              <circle cx="42" cy="42" r="38" stroke="rgb(34 211 238 / .2)" strokeWidth="2" />
              <circle className="insider-draw" cx="42" cy="42" r="25" stroke="#22D3EE" strokeWidth="2.5" />
              <path className="insider-draw" d="M30 43l8 8 16-17" stroke="#22D3EE" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" />
            </svg>
            <h2 id="insider-title" className="text-[1.875rem] font-bold">
              Check your inbox.
            </h2>
            <p className="text-[0.9375rem] leading-relaxed text-mist-400">
              We sent you a confirmation email. Click the link in it to join the network. The link works for 48 hours.
            </p>
            <div className="flex flex-wrap justify-center gap-2">
              {chosen.map((id) => (
                <span key={id} className="rounded-full border border-signal-400/35 px-3 py-1.5 text-xs text-signal-300">
                  {TOPICS.find((t) => t.id === id)?.label}
                </span>
              ))}
            </div>
            <button
              type="button"
              data-autofocus
              onClick={close}
              className="insider-cta mt-2 h-12 rounded-xl border border-white/16 px-7 text-sm text-white"
            >
              Back to Electronics 101
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
