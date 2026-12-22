"use client";

import { useEffect, useRef, useState, useSyncExternalStore } from "react";
import type { FormEvent } from "react";
import Link from "next/link";
import { Field, inputClass } from "./Field";
import { Button, ButtonLink } from "@/components/ui/primitives";
import { CAREERS_API, CAREERS_EMAIL } from "@/content/careers";
import { interestLevels, interestTimes, plannedWorkshops } from "@/content/interest";
import { cn } from "@/lib/utils";

type Errors = Record<string, string>;

const EMAIL_RE = /^[^\s@<>"',;]+@[^\s@<>"',;]+\.[A-Za-z]{2,}$/;
/** The order on the page, so that focus goes to the first problem. */
const ORDER = ["topics", "name", "email", "level", "time"];
const never = () => () => {};

/** Interest in planned workshops. The careers worker stores it and repeats every check. */
export function InterestForm() {
  const form = useRef<HTMLFormElement>(null);
  const result = useRef<HTMLDivElement>(null);
  // When the form appeared: the worker treats a form sent in under 3 s as a bot.
  const shownAt = useRef(0);
  useEffect(() => {
    shownAt.current = Date.now();
  }, []);

  // A poster can link to ?topic=<id>, which ticks that workshop.
  const linked = useSyncExternalStore(never, () => new URLSearchParams(location.search).get("topic") ?? "", () => "");
  const [chosen, setChosen] = useState<string[] | null>(null);
  const picked = chosen ?? plannedWorkshops.filter((w) => w.id === linked).map((w) => w.id as string);
  const toggle = (id: string) => setChosen(picked.includes(id) ? picked.filter((x) => x !== id) : [...picked, id]);

  const [errors, setErrors] = useState<Errors>({});
  const [problem, setProblem] = useState("");
  const [busy, setBusy] = useState(false);
  const [done, setDone] = useState(false);
  useEffect(() => {
    if (done) result.current?.focus();
  }, [done]);

  const showErrors = (found: Errors) => {
    setErrors(found);
    const first = ORDER.find((id) => found[id]);
    if (first) form.current?.querySelector<HTMLElement>(first === "topics" ? "[name=topics]" : `#${first}`)?.focus();
  };

  async function submit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const d = new FormData(e.currentTarget);
    const text = (k: string) => String(d.get(k) ?? "").trim();
    const body = {
      topics: picked,
      other: text("other"),
      name: text("name"),
      email: text("email"),
      level: text("level"),
      time: text("time"),
      hp: text("website"),
      ms: Date.now() - shownAt.current,
    };
    const found: Errors = {};
    if (!picked.length && !body.other) found.topics = "Select at least one workshop, or write your own topic.";
    if (body.name.length < 2) found.name = "Enter your name.";
    if (!EMAIL_RE.test(body.email)) found.email = "Enter a valid email address.";
    if (!body.level) found.level = "Select one.";
    if (!body.time) found.time = "Select one.";
    setProblem("");
    showErrors(found);
    if (Object.keys(found).length) return;

    setBusy(true);
    try {
      const r = await fetch(`${CAREERS_API}/interest`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(body),
      });
      const a = (await r.json().catch(() => ({}))) as { ok?: boolean; error?: string; errors?: Errors };
      if (r.ok && a.ok) return setDone(true);
      if (a.errors) showErrors(a.errors);
      setProblem(a.error ?? "We could not save your answer. Try again later.");
    } catch {
      setProblem("We could not reach the server. Your answers are still here. Try again in a few minutes.");
    } finally {
      setBusy(false);
    }
  }

  if (done) {
    return (
      <div ref={result} tabIndex={-1} className="rounded-2xl border border-accent/40 bg-accent/10 p-8 outline-none">
        <h2 className="text-2xl font-bold">Thank you. Your answer is saved.</h2>
        <p className="mt-3 text-muted">
          We email you when we open a workshop that you selected. To change your answer, send the form again with the same
          email address.
        </p>
        <ButtonLink href="/workshops" className="mt-6">
          See the open workshops
        </ButtonLink>
      </div>
    );
  }

  const aria = (id: string) => ({
    "aria-invalid": Boolean(errors[id]),
    "aria-describedby": errors[id] ? `${id}-error` : undefined,
  });
  const select = (id: string, options: { value: string; label: string }[]) => (
    <select
      id={id}
      name={id}
      defaultValue=""
      required
      // explicit colours: a native select inherits the OS theme otherwise
      style={{ backgroundColor: "var(--bg-elevated)", color: "var(--fg)" }}
      className={inputClass(Boolean(errors[id]))}
      {...aria(id)}
    >
      <option value="">Choose one…</option>
      {options.map((o) => (
        <option key={o.value} value={o.value}>
          {o.label}
        </option>
      ))}
    </select>
  );

  return (
    <form ref={form} onSubmit={submit} noValidate className="relative space-y-10">
      <fieldset aria-describedby={errors.topics ? "topics-error" : undefined}>
        <legend className="text-xl font-bold">Workshops you want</legend>
        <p className="mt-2 text-sm text-muted">Select one or more.</p>
        <div className="mt-5 grid gap-3 sm:grid-cols-2">
          {plannedWorkshops.map((w) => {
            const on = picked.includes(w.id);
            return (
              <label
                key={w.id}
                className={cn(
                  "flex cursor-pointer items-start gap-3 rounded-xl border p-4 transition-colors",
                  on ? "border-accent bg-accent/10" : "border-line bg-elevated",
                )}
              >
                <input
                  type="checkbox"
                  name="topics"
                  value={w.id}
                  checked={on}
                  onChange={() => toggle(w.id)}
                  className="mt-1 size-4 shrink-0 accent-[var(--accent)]"
                />
                <span className="min-w-0">
                  <span className="block text-sm font-semibold">{w.title}</span>
                  <span className="mt-1 block text-xs text-muted">{w.detail}</span>
                </span>
              </label>
            );
          })}
        </div>
        {errors.topics ? (
          <p id="topics-error" className="mt-2 text-xs font-medium text-stop-400">
            {errors.topics}
          </p>
        ) : null}
        <div className="mt-6">
          <Field id="other" label="Another topic">
            <input id="other" name="other" maxLength={200} className={inputClass()} />
          </Field>
        </div>
      </fieldset>

      <fieldset className="space-y-6">
        <legend className="text-xl font-bold">About you</legend>
        <div className="grid gap-6 sm:grid-cols-2">
          <Field id="name" label="Name" required error={errors.name}>
            <input id="name" name="name" autoComplete="name" maxLength={80} required className={inputClass(Boolean(errors.name))} {...aria("name")} />
          </Field>
          <Field id="email" label="Email" required error={errors.email}>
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
              {...aria("email")}
            />
          </Field>
          <Field id="level" label="You are a" required error={errors.level}>
            {select("level", interestLevels)}
          </Field>
          <Field id="time" label="Best time" required error={errors.time}>
            {select("time", interestTimes)}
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

      <div>
        <Button type="submit" size="lg" disabled={busy}>
          {busy ? "Sending…" : "I am interested"}
        </Button>
        <p role="alert" className="mt-4 text-sm font-medium text-stop-400">
          {problem}
        </p>
        <p className="mt-4 text-xs leading-relaxed text-faint">
          We use your answers to plan workshops and to email you when one that you selected opens. We delete them after 12
          months, or earlier if you ask at {CAREERS_EMAIL}. See the{" "}
          <Link href="/legal/privacy" className="underline">
            privacy policy
          </Link>
          .
        </p>
      </div>
    </form>
  );
}
