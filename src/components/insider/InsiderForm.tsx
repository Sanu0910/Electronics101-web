"use client";

import { useEffect, useRef, useState } from "react";
import type { FormEvent } from "react";
import Link from "next/link";
import { cn } from "@/lib/utils";
import { INSIDER_API, TOPICS, insiderMemory } from "./topics";

const EMAIL_RE = /^[^\s@<>"',;]+@[^\s@<>"',;]+\.[A-Za-z]{2,}$/;

/**
 * Topic cards + email form. Used by the popup (step 2) and by the /insider page.
 * The worker repeats every check; these are only for quick feedback.
 */
export function InsiderForm({
  onDone,
  page,
}: {
  onDone: (chosen: string[]) => void;
  page: string;
}) {
  // When the form appeared: the worker treats a form sent in under 2 s as a bot.
  const shownAt = useRef(0);
  useEffect(() => {
    shownAt.current = Date.now();
  }, []);
  const [picked, setPicked] = useState<string[]>([]);
  const [email, setEmail] = useState("");
  const [name, setName] = useState("");
  const [consent, setConsent] = useState(false);
  const [hp, setHp] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  const toggle = (id: string) => {
    setError("");
    setPicked((p) => (p.includes(id) ? p.filter((x) => x !== id) : [...p, id]));
  };

  async function submit(e: FormEvent) {
    e.preventDefault();
    if (!picked.length) return setError("Pick at least one topic.");
    if (!EMAIL_RE.test(email.trim())) return setError("Enter a valid email address.");
    if (!consent) return setError("Tick the consent box to subscribe.");
    setBusy(true);
    setError("");
    try {
      const r = await fetch(INSIDER_API, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email: email.trim(), name: name.trim(), topics: picked, consent, hp, ms: Date.now() - shownAt.current, page }),
      });
      const d = (await r.json().catch(() => ({}))) as { ok?: boolean; error?: string };
      if (!r.ok || !d.ok) throw new Error(d.error || "We could not subscribe you. Try again later.");
      insiderMemory.subscribed();
      onDone(picked);
    } catch (err) {
      // Network down or worker unavailable: the site keeps working, the visitor sees one line.
      setError(err instanceof Error && err.message !== "Failed to fetch" ? err.message : "We could not reach the server. Try again later.");
    } finally {
      setBusy(false);
    }
  }

  const fieldCls =
    "mt-1.5 h-12 w-full rounded-xl border border-white/15 bg-ink-950/60 px-3.5 text-sm text-white placeholder:text-mist-500 transition-shadow focus:border-signal-400 focus:shadow-[0_0_0_3px_rgb(34_211_238/0.18)] focus:outline-none";

  return (
    <form onSubmit={submit} noValidate className="flex flex-col gap-5">
      <fieldset>
        <legend className="sr-only">Topics</legend>
        <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-4 sm:gap-3">
          {TOPICS.map((t, i) => {
            const on = picked.includes(t.id);
            return (
              <button
                key={t.id}
                type="button"
                aria-pressed={on}
                onClick={() => toggle(t.id)}
                style={{ animationDelay: `${i * 40}ms` }}
                className={cn(
                  "insider-card relative flex min-h-[6.25rem] flex-col justify-between gap-2.5 rounded-2xl border p-3.5 text-left text-white",
                  on
                    ? "border-signal-400 bg-signal-400/10 shadow-[0_0_24px_rgb(34_211_238/0.18)]"
                    : "border-white/10 bg-ink-950/45 hover:border-signal-400/55",
                )}
              >
                <svg
                  aria-hidden="true"
                  width="26"
                  height="26"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="1.6"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  className={on ? "text-signal-400" : "text-mist-400"}
                >
                  <path d={t.icon} />
                </svg>
                <span className="pr-5 text-[0.8125rem] font-semibold leading-snug">{t.label}</span>
                {on && (
                  <span className="insider-tick absolute right-3 top-3 grid size-5 place-items-center rounded-full bg-signal-400">
                    <svg aria-hidden="true" width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="#070B14" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round">
                      <path d="M5 12l5 5 9-10" />
                    </svg>
                  </span>
                )}
              </button>
            );
          })}
        </div>
      </fieldset>

      <div className="grid gap-3 sm:grid-cols-2">
        <label className="text-xs text-mist-400">
          First name (optional)
          <input className={fieldCls} type="text" autoComplete="given-name" maxLength={60} value={name} onChange={(e) => setName(e.target.value)} />
        </label>
        <label className="text-xs text-mist-400">
          Email address <span aria-hidden="true">*</span>
          <input
            className={fieldCls}
            type="email"
            required
            autoComplete="email"
            inputMode="email"
            placeholder="you@company.com"
            value={email}
            onChange={(e) => {
              setEmail(e.target.value);
              setError("");
            }}
          />
        </label>
      </div>

      {/* Honeypot: hidden from people and screen readers; bots fill it. */}
      <div aria-hidden="true" className="absolute -left-[9999px] h-px w-px overflow-hidden">
        <label>
          Website
          <input tabIndex={-1} autoComplete="off" value={hp} onChange={(e) => setHp(e.target.value)} />
        </label>
      </div>

      <label className="flex cursor-pointer items-start gap-3 text-[0.8125rem] leading-relaxed text-mist-300">
        <input
          type="checkbox"
          checked={consent}
          onChange={(e) => {
            setConsent(e.target.checked);
            setError("");
          }}
          className="mt-0.5 size-[18px] shrink-0 accent-signal-400"
        />
        <span>
          I agree to get Electronics 101 emails about the topics I picked. I can unsubscribe at any time.{" "}
          <Link href="/legal/privacy" className="text-signal-400 underline-offset-2 hover:underline">
            Privacy policy
          </Link>
        </span>
      </label>

      {error && (
        <p role="alert" className="-mt-2 text-sm text-stop-400">
          {error}
        </p>
      )}

      <div className="flex flex-col-reverse gap-4 sm:flex-row sm:items-center sm:justify-between">
        <p className="max-w-md text-xs leading-relaxed text-mist-400">
          No spam. No unnecessary emails. Only important engineering updates and useful resources. Unsubscribe anytime.
        </p>
        <button
          type="submit"
          disabled={busy}
          className="insider-cta h-[3.25rem] shrink-0 rounded-xl bg-signal-400 px-6 font-mono text-[0.8125rem] font-semibold tracking-[0.08em] text-ink-950 disabled:opacity-60"
        >
          {busy ? "SENDING…" : "JOIN THE NETWORK →"}
        </button>
      </div>
    </form>
  );
}
