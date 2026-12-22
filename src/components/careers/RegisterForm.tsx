"use client";

import { useEffect, useRef, useState } from "react";
import type { FormEvent, ReactNode } from "react";
import Link from "next/link";
import { Field, inputClass } from "@/components/forms/Field";
import { Button, ButtonLink } from "@/components/ui/primitives";
import { CAREERS_API, CAREERS_EMAIL, qualifications, states, tracks } from "@/content/careers";
import { cn } from "@/lib/utils";

type Errors = Record<string, string>;
type Done = { code: string; mailed: boolean };

const EMAIL_RE = /^[^\s@<>"',;]+@[^\s@<>"',;]+\.[A-Za-z]{2,}$/;
const MAX_TRACKS = 3;

/** The page is rebuilt often, so the year of the build is close enough for this list. */
const THIS_YEAR = new Date().getFullYear();
const YEARS = Array.from({ length: 9 }, (_, i) => THIS_YEAR + 2 - i);

/** The order on the page, so that focus goes to the first problem. */
const ORDER = ["name", "email", "state", "qualification", "status", "gradYear", "tracks", "accurate", "adult", "privacy"];

/** Error attributes for a control, so that a screen reader reads the message. */
const aria = (id: string, errors: Errors, hint?: boolean) => ({
  "aria-invalid": Boolean(errors[id]),
  "aria-describedby": [hint && `${id}-hint`, errors[id] && `${id}-error`].filter(Boolean).join(" ") || undefined,
});

/** The worker repeats every check. These are only for quick feedback. */
export function RegisterForm() {
  const form = useRef<HTMLFormElement>(null);
  const result = useRef<HTMLDivElement>(null);
  // When the form appeared: the worker treats a form sent in under 3 s as a bot.
  const shownAt = useRef(0);
  useEffect(() => {
    shownAt.current = Date.now();
  }, []);

  const [picked, setPicked] = useState<string[]>([]);
  const [errors, setErrors] = useState<Errors>({});
  const [problem, setProblem] = useState("");
  const [busy, setBusy] = useState(false);
  const [done, setDone] = useState<Done | null>(null);

  useEffect(() => {
    if (done) result.current?.focus();
  }, [done]);

  const showErrors = (found: Errors) => {
    setErrors(found);
    const first = ORDER.find((id) => found[id]);
    if (first) form.current?.querySelector<HTMLElement>(first === "tracks" ? "[name=tracks]" : `#${first}`)?.focus();
  };

  const toggle = (id: string) =>
    setPicked((p) => (p.includes(id) ? p.filter((x) => x !== id) : [...p, id]));

  async function submit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const d = new FormData(e.currentTarget);
    const text = (k: string) => String(d.get(k) ?? "").trim();
    const body = {
      name: text("name"),
      email: text("email"),
      state: text("state"),
      qualification: text("qualification"),
      status: text("status"),
      gradYear: Number(text("gradYear")),
      tracks: picked,
      help: text("help"),
      accurate: d.has("accurate"),
      adult: d.has("adult"),
      privacy: d.has("privacy"),
      updates: d.has("updates"),
      hp: text("website"),
      ms: Date.now() - shownAt.current,
    };

    const found: Errors = {};
    if (body.name.length < 2) found.name = "Enter your name.";
    if (!EMAIL_RE.test(body.email)) found.email = "Enter a valid email address.";
    if (!body.state) found.state = "Select your state.";
    if (!body.qualification) found.qualification = "Select your qualification.";
    if (!body.status) found.status = "Select your current status.";
    if (!body.gradYear) found.gradYear = "Select your graduation year.";
    if (!picked.length) found.tracks = "Select one, two or three tracks.";
    if (!body.accurate) found.accurate = "Confirm that your information is accurate.";
    if (!body.adult) found.adult = "You must be 18 or older to register.";
    if (!body.privacy) found.privacy = "Read the privacy notice and confirm.";
    setProblem("");
    showErrors(found);
    if (Object.keys(found).length) return;

    setBusy(true);
    try {
      const r = await fetch(`${CAREERS_API}/register`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(body),
      });
      const a = (await r.json().catch(() => ({}))) as { ok?: boolean; error?: string; errors?: Errors } & Partial<Done>;
      if (r.ok && a.ok) return setDone({ code: a.code ?? "", mailed: a.mailed !== false });
      if (a.errors) showErrors(a.errors);
      setProblem(a.error ?? "We could not save your registration. Try again later.");
    } catch {
      setProblem("We could not reach the server. Your answers are still here. Try again in a few minutes.");
    } finally {
      setBusy(false);
    }
  }

  if (done) {
    return (
      <div ref={result} tabIndex={-1} className="rounded-2xl border border-accent/40 bg-accent/10 p-8 outline-none">
        <h2 className="text-2xl font-bold">You are registered.</h2>
        {done.code ? (
          <p className="mt-3 text-muted">
            Your registration code is <strong className="text-fg">{done.code}</strong>.
          </p>
        ) : null}
        <p className="mt-3 text-muted">
          {done.mailed
            ? "We sent a confirmation to your email address. If you do not see it, look in your spam folder. It has a link that deletes your registration."
            : `Your registration is saved, but we could not send the confirmation email. To change or delete your registration, email ${CAREERS_EMAIL}.`}
        </p>
        <div className="mt-6 flex flex-wrap gap-3">
          <ButtonLink href="/rf-career-connect#vacancies">See the vacancies</ButtonLink>
          <ButtonLink href="/series" variant="secondary">
            Start a free series
          </ButtonLink>
        </div>
      </div>
    );
  }

  const select = (id: string, options: { value: string; label: string }[]) => (
    <select
      id={id}
      name={id}
      defaultValue=""
      required
      // explicit colours: a native select inherits the OS theme otherwise
      style={{ backgroundColor: "var(--bg-elevated)", color: "var(--fg)" }}
      className={inputClass(Boolean(errors[id]))}
      {...aria(id, errors)}
    >
      <option value="">Choose one…</option>
      {options.map((o) => (
        <option key={o.value} value={o.value}>
          {o.label}
        </option>
      ))}
    </select>
  );
  const same = (list: string[]) => list.map((v) => ({ value: v, label: v }));

  const consent = (id: string, children: ReactNode) => (
    <div>
      <label className="flex cursor-pointer items-start gap-3 text-sm leading-relaxed text-muted">
        <input id={id} name={id} type="checkbox" className="mt-1 size-4 shrink-0 accent-[var(--accent)]" {...aria(id, errors)} />
        <span>{children}</span>
      </label>
      {errors[id] ? (
        <p id={`${id}-error`} className="ml-7 mt-1 text-xs font-medium text-stop-400">
          {errors[id]}
        </p>
      ) : null}
    </div>
  );

  return (
    <form ref={form} onSubmit={submit} noValidate className="relative space-y-10">
      <fieldset className="space-y-6">
        <legend className="text-xl font-bold">About you</legend>
        <div className="grid gap-6 sm:grid-cols-2">
          <Field id="name" label="Full name" required error={errors.name}>
            <input id="name" name="name" autoComplete="name" maxLength={80} required className={inputClass(Boolean(errors.name))} {...aria("name", errors)} />
          </Field>
          <Field id="email" label="Email" required error={errors.email} hint="We send your confirmation here.">
            <input
              id="email"
              name="email"
              type="email"
              inputMode="email"
              autoComplete="email"
              spellCheck={false}
              maxLength={254}
              required
              className={inputClass(Boolean(errors.email))}
              {...aria("email", errors, true)}
            />
          </Field>
          <Field id="state" label="State" required error={errors.state}>
            {select("state", same(states))}
          </Field>
          <Field id="qualification" label="Qualification" required error={errors.qualification}>
            {select("qualification", same(qualifications))}
          </Field>
          <Field id="status" label="Current status" required error={errors.status}>
            {select("status", [
              { value: "final-year", label: "Final-year student" },
              { value: "graduated", label: "Graduated" },
            ])}
          </Field>
          <Field id="gradYear" label="Graduation year" required error={errors.gradYear}>
            {select("gradYear", same(YEARS.map(String)))}
          </Field>
        </div>
      </fieldset>

      <fieldset aria-describedby={cn("tracks-hint", errors.tracks && "tracks-error")}>
        <legend className="text-xl font-bold">
          Your tracks
          <span className="ml-1 text-accent" aria-hidden="true">
            *
          </span>
        </legend>
        <p id="tracks-hint" className="mt-2 text-sm text-muted">
          Select up to three. Start with the one you want most.
        </p>
        <div className="mt-5 grid gap-3 sm:grid-cols-2">
          {tracks.map((t) => {
            const on = picked.includes(t.id);
            const full = !on && picked.length >= MAX_TRACKS;
            return (
              <label
                key={t.id}
                className={cn(
                  "flex items-start gap-3 rounded-xl border p-4 transition-colors",
                  on ? "border-accent bg-accent/10" : "border-line bg-elevated",
                  full ? "cursor-not-allowed opacity-50" : "cursor-pointer",
                )}
              >
                <input
                  type="checkbox"
                  name="tracks"
                  value={t.id}
                  checked={on}
                  disabled={full}
                  onChange={() => toggle(t.id)}
                  className="mt-1 size-4 shrink-0 accent-[var(--accent)]"
                />
                <span className="min-w-0">
                  <span className="block text-sm font-semibold">{t.title}</span>
                  <span className="mt-1 block text-xs text-muted">{t.detail}</span>
                </span>
              </label>
            );
          })}
        </div>
        {errors.tracks ? (
          <p id="tracks-error" className="mt-2 text-xs font-medium text-stop-400">
            {errors.tracks}
          </p>
        ) : null}
        <div className="mt-6">
          <Field id="help" label="What do you need the most help with?" hint="For example: resume, a project, or technical interviews. We use the answers to plan the webinars.">
            <textarea id="help" name="help" rows={3} maxLength={500} aria-describedby="help-hint" className={inputClass()} />
          </Field>
        </div>
      </fieldset>

      {/* Honeypot: hidden from people and screen readers; bots fill it. */}
      <div aria-hidden="true" className="absolute -left-[9999px] h-px w-px overflow-hidden">
        <label>
          Website
          <input name="website" tabIndex={-1} autoComplete="off" />
        </label>
      </div>

      <fieldset className="space-y-4">
        <legend className="text-xl font-bold">Your consent</legend>
        <p className="text-sm text-muted">The first three are necessary to register.</p>
        {consent("accurate", "I confirm that the information I submit is accurate to the best of my knowledge.")}
        {consent("adult", "I am 18 or older.")}
        {consent(
          "privacy",
          <>
            I have read the{" "}
            <Link href="/rf-career-connect/privacy" target="_blank" className="text-accent underline">
              privacy notice
            </Link>{" "}
            and I understand how Electronics 101 uses my information for RF Career Connect.
          </>,
        )}
        {consent("updates", "Optional: email me about free career webinars (with the joining link) and new vacancies. I can stop these emails at any time.")}
      </fieldset>

      <div>
        <Button type="submit" size="lg" disabled={busy}>
          {busy ? "Sending…" : "Register for free"}
        </Button>
        <p role="alert" className="mt-4 text-sm font-medium text-stop-400">
          {problem}
        </p>
      </div>
    </form>
  );
}
