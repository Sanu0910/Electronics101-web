"use client";

import { useState } from "react";
import { Field, inputClass } from "./Field";
import { Button } from "@/components/ui/primitives";
import { cn } from "@/lib/utils";

/**
 * Pre-workshop survey, one common link for every workshop (/survey). Four
 * short steps; answers go to the e101-survey Cloudflare Worker (own D1
 * database), which stores them and alerts the instructor on Telegram.
 * Required: the workshop, name, email and the skill levels. The topic list
 * follows the chosen workshop's agenda; antenna questions only appear for
 * antenna workshops.
 */
const API = "https://e101-survey.sanuroybhs.workers.dev/submit";

const LEVELS = ["None", "Basic", "Comfortable", "Expert"] as const;
const SKILLS = [
  "RF basics (S-parameters, Smith chart, matching)",
  "Antennas",
  "HFSS / CST / other EM tools",
  "Python",
  "Circuit simulators (ngspice, Qucs, ADS)",
  "PCB design (KiCad, Altium)",
  "AI tools (ChatGPT, Claude, Copilot)",
];
const WHY = [
  "Job or interview",
  "A current project",
  "Research or thesis",
  "Switching careers",
  "Curiosity",
];
const LICENSED = ["Full licence", "Student version", "No access"];
const FREE = ["Installed", "Not yet", "Need help"];
const TOOLS: [string, string[]][] = [
  ["Ansys HFSS", LICENSED],
  ["CST Studio", LICENSED],
  ["openEMS (free)", FREE],
  ["Qucs-S (free)", FREE],
  ["KiCad (free)", FREE],
  ["Python", FREE],
];
const STEPS = ["About you", "Your level", "What you want", "How you'll attend"];

type A = Record<string, unknown>;

export type SurveyWorkshop = {
  slug: string;
  title: string;
  when: string;
  topics: string[];
  antenna: boolean;
};

function Choice({
  name,
  options,
  value,
  onChange,
  legend,
  required,
  error,
}: {
  name: string;
  options: readonly string[];
  value?: string;
  onChange: (v: string) => void;
  legend: string;
  required?: boolean;
  error?: string;
}) {
  return (
    <fieldset>
      <legend className="block text-sm font-medium">
        {legend}
        {required ? (
          <span className="ml-1 text-accent" aria-hidden="true">
            *
          </span>
        ) : (
          <span className="ml-2 text-xs font-normal text-faint">Optional</span>
        )}
      </legend>
      <div className="mt-2 flex flex-wrap gap-2">
        {options.map((o) => (
          <label
            key={o}
            className={cn(
              "cursor-pointer rounded-full border px-4 py-2 text-sm transition-colors",
              value === o
                ? "border-accent bg-accent/15 text-fg"
                : "border-line text-muted hover:border-accent",
            )}
          >
            <input
              type="radio"
              name={name}
              value={o}
              checked={value === o}
              onChange={() => onChange(o)}
              className="sr-only"
            />
            {o}
          </label>
        ))}
      </div>
      {error ? (
        <p className="mt-1.5 text-xs font-medium text-stop-400">{error}</p>
      ) : null}
    </fieldset>
  );
}

function Multi({
  options,
  value,
  onChange,
  legend,
  max,
}: {
  options: string[];
  value: string[];
  onChange: (v: string[]) => void;
  legend: string;
  max?: number;
}) {
  const toggle = (o: string) =>
    onChange(
      value.includes(o)
        ? value.filter((x) => x !== o)
        : max && value.length >= max
          ? value
          : [...value, o],
    );
  return (
    <fieldset>
      <legend className="block text-sm font-medium">
        {legend}
        <span className="ml-2 text-xs font-normal text-faint">Optional</span>
      </legend>
      <div className="mt-2 grid gap-2">
        {options.map((o) => (
          <label
            key={o}
            className="flex cursor-pointer items-start gap-3 text-sm text-muted"
          >
            <input
              type="checkbox"
              checked={value.includes(o)}
              onChange={() => toggle(o)}
              className="mt-0.5 h-4 w-4 accent-[var(--accent)]"
            />
            <span>{o}</span>
          </label>
        ))}
      </div>
    </fieldset>
  );
}

export function SurveyForm({ workshops }: { workshops: SurveyWorkshop[] }) {
  const [step, setStep] = useState(0);
  const [a, setA] = useState<A>({
    levels: {},
    tools: {},
    why: [],
    topics: [],
    workshop: workshops.length === 1 ? workshops[0].slug : "",
  });
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [sending, setSending] = useState(false);
  const [done, setDone] = useState(false);
  const [failed, setFailed] = useState(false);

  const clear = (k: string) =>
    setErrors((e) => {
      if (!(k in e)) return e;
      const rest = { ...e };
      delete rest[k];
      return rest;
    });
  const str = (k: string) => (typeof a[k] === "string" ? (a[k] as string) : "");
  const chosen = workshops.find((w) => w.slug === str("workshop"));
  const topics = chosen?.topics ?? [];
  const antenna = chosen?.antenna ?? false;
  const workshopTitle = chosen?.title ?? "the workshop";

  const set = (k: string, v: unknown) => {
    setA((s) => ({ ...s, [k]: v }));
    clear(k);
  };
  const setIn = (group: "levels" | "tools", k: string, v: string) => {
    setA((s) => ({
      ...s,
      [group]: { ...(s[group] as Record<string, string>), [k]: v },
    }));
    clear(k);
  };
  const levels = a.levels as Record<string, string>;
  const tools = a.tools as Record<string, string>;

  const check = (s: number) => {
    const e: Record<string, string> = {};
    if (s === 0) {
      if (!chosen) e.workshop = "Please choose your workshop.";
      if (str("name").trim().length < 2) e.name = "Please enter your name.";
      if (!/^\S+@\S+\.\S+$/.test(str("email").trim()))
        e.email = "Please enter the email you registered with.";
    }
    if (s === 1)
      SKILLS.forEach((k) => {
        if (!levels[k]) e[k] = "Please choose one.";
      });
    setErrors(e);
    return !Object.keys(e).length;
  };

  const next = () => {
    if (!check(step)) return;
    setStep((s) => s + 1);
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  const submit = async (ev: React.FormEvent) => {
    ev.preventDefault();
    if (step < STEPS.length - 1) return next();
    setSending(true);
    setFailed(false);
    try {
      const res = await fetch(API, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          ...a,
          topics: (a.topics as string[]).filter((t) => topics.includes(t)),
          name: str("name").trim(),
          email: str("email").trim(),
          workshopTitle,
        }),
      });
      if (!res.ok) throw new Error(String(res.status));
      setDone(true);
      window.scrollTo({ top: 0, behavior: "smooth" });
    } catch {
      setFailed(true);
    }
    setSending(false);
  };

  if (done) {
    return (
      <div
        role="status"
        aria-live="polite"
        className="rounded-2xl border border-accent/40 bg-accent/10 p-8"
      >
        <h2 className="text-xl font-bold">
          Thank you{str("name") ? `, ${str("name").split(" ")[0]}` : ""}
        </h2>
        <p className="mt-3 text-muted">
          Your answers have reached the instructor. They will be used to shape
          the examples, the pace and the hands-on parts of {workshopTitle}. See
          you in the session.
        </p>
        {a.ram === "Under 8 GB" || a.ram === "8 GB" ? (
          <p className="mt-3 text-sm text-muted">
            With {String(a.ram)} of RAM you can follow everything; we will share
            lighter simulation settings for the hands-on parts.
          </p>
        ) : null}
      </div>
    );
  }

  const ta = (id: string, placeholder: string) => (
    <textarea
      id={id}
      rows={3}
      value={str(id)}
      onChange={(e) => set(id, e.target.value)}
      placeholder={placeholder}
      className={inputClass()}
    />
  );

  return (
    <form onSubmit={submit} noValidate className="space-y-8">
      {/* Progress */}
      <div>
        <p className="text-sm font-medium text-accent">
          Step {step + 1} of {STEPS.length}: {STEPS[step]}
        </p>
        <div className="mt-3 flex gap-2" aria-hidden="true">
          {STEPS.map((s, i) => (
            <div
              key={s}
              className={cn(
                "h-1.5 flex-1 rounded-full",
                i <= step ? "bg-accent" : "bg-line",
              )}
            />
          ))}
        </div>
      </div>

      {/* Honeypot: hidden from people, bots fill it. */}
      <input
        type="text"
        name="website"
        tabIndex={-1}
        autoComplete="off"
        className="hidden"
        onChange={(e) => set("website", e.target.value)}
      />

      {step === 0 && (
        <div className="space-y-6">
          <Field
            id="workshop"
            label="Which workshop are you joining?"
            required
            error={errors.workshop}
          >
            <select
              id="workshop"
              value={str("workshop")}
              onChange={(e) => set("workshop", e.target.value)}
              aria-invalid={Boolean(errors.workshop)}
              style={{
                backgroundColor: "var(--bg-elevated)",
                color: "var(--fg)",
              }}
              className={inputClass(Boolean(errors.workshop))}
            >
              <option value="">Choose…</option>
              {workshops.map((w) => (
                <option key={w.slug} value={w.slug}>
                  {w.title} ({w.when})
                </option>
              ))}
            </select>
          </Field>
          <div className="grid gap-6 sm:grid-cols-2">
            <Field
              id="name"
              label="Name for your certificate"
              required
              error={errors.name}
            >
              <input
                id="name"
                type="text"
                autoComplete="name"
                value={str("name")}
                onChange={(e) => set("name", e.target.value)}
                aria-invalid={Boolean(errors.name)}
                className={inputClass(Boolean(errors.name))}
              />
            </Field>
            <Field
              id="email"
              label="Email you registered with"
              required
              error={errors.email}
            >
              <input
                id="email"
                type="email"
                autoComplete="email"
                value={str("email")}
                onChange={(e) => set("email", e.target.value)}
                aria-invalid={Boolean(errors.email)}
                className={inputClass(Boolean(errors.email))}
              />
            </Field>
          </div>
          <Choice
            name="role"
            legend="You are a"
            options={["Student", "Working engineer", "Researcher", "Other"]}
            value={str("role")}
            onChange={(v) => set("role", v)}
          />
          <div className="grid gap-6 sm:grid-cols-2">
            <Field id="org" label="College or company">
              <input
                id="org"
                type="text"
                value={str("org")}
                onChange={(e) => set("org", e.target.value)}
                className={inputClass()}
              />
            </Field>
            <Field id="country" label="Country">
              <input
                id="country"
                type="text"
                autoComplete="country-name"
                value={str("country")}
                onChange={(e) => set("country", e.target.value)}
                className={inputClass()}
              />
            </Field>
          </div>
        </div>
      )}

      {step === 1 && (
        <div className="space-y-7">
          <p className="text-sm text-muted">
            There are no wrong answers. This only sets the pace.
          </p>
          {SKILLS.map((k) => (
            <Choice
              key={k}
              name={k}
              legend={k}
              options={LEVELS}
              value={levels[k]}
              onChange={(v) => setIn("levels", k, v)}
              required
              error={errors[k]}
            />
          ))}
          {antenna && (
            <>
              <Choice
                name="antenna_project"
                legend="Have you completed an antenna design project before?"
                options={[
                  "No",
                  "Yes, in a course",
                  "Yes, thesis or research",
                  "Yes, at work",
                ]}
                value={str("antenna_project")}
                onChange={(v) => set("antenna_project", v)}
              />
              {str("antenna_project").startsWith("Yes") && (
                <Field id="antenna_project_what" label="Briefly, what was it?">
                  <input
                    id="antenna_project_what"
                    type="text"
                    value={str("antenna_project_what")}
                    onChange={(e) =>
                      set("antenna_project_what", e.target.value)
                    }
                    className={inputClass()}
                  />
                </Field>
              )}
              <Choice
                name="fabricated"
                legend="Have you fabricated a PCB or an antenna?"
                options={["No", "PCB only", "Antenna", "Both"]}
                value={str("fabricated")}
                onChange={(v) => set("fabricated", v)}
              />
              {str("fabricated") && str("fabricated") !== "No" && (
                <Choice
                  name="vna"
                  legend="Did you measure it on a VNA?"
                  options={["Yes", "No"]}
                  value={str("vna")}
                  onChange={(v) => set("vna", v)}
                />
              )}
            </>
          )}
        </div>
      )}

      {step === 2 && (
        <div className="space-y-7">
          <Multi
            legend="Why did you join? (up to 2)"
            options={WHY}
            value={a.why as string[]}
            onChange={(v) => set("why", v)}
            max={2}
          />
          <Field
            id="goal"
            label="The one thing you most want to be able to do by the end"
          >
            {ta(
              "goal",
              "e.g. set up and tune a patch antenna in HFSS on my own",
            )}
          </Field>
          {antenna && (
            <Field
              id="difficulty"
              label="The biggest technical difficulty you face in antenna design right now"
            >
              {ta(
                "difficulty",
                "e.g. my simulated resonance never matches the measured one",
              )}
            </Field>
          )}
          {topics.length ? (
            <Multi
              legend="Which topics matter most to you?"
              options={topics}
              value={a.topics as string[]}
              onChange={(v) => set("topics", v)}
            />
          ) : null}
          <Field
            id="problem"
            label="A real problem from your work or study you'd like us to look at"
            hint="The best ones become live examples in class."
          >
            {ta("problem", "Describe it in a few lines")}
          </Field>
        </div>
      )}

      {step === 3 && (
        <div className="space-y-7">
          <Choice
            name="handson"
            legend="Will you do the hands-on parts?"
            options={["Yes, hands-on", "I'll mostly watch"]}
            value={str("handson")}
            onChange={(v) => set("handson", v)}
          />
          <fieldset>
            <legend className="block text-sm font-medium">
              Your software
              <span className="ml-2 text-xs font-normal text-faint">
                Optional
              </span>
            </legend>
            <div className="mt-3 space-y-4">
              {TOOLS.map(([t, opts]) => (
                <div
                  key={t}
                  className="grid gap-2 sm:grid-cols-[10rem_1fr] sm:items-center"
                >
                  <span className="text-sm text-muted">{t}</span>
                  <div className="flex flex-wrap gap-2">
                    {opts.map((o) => (
                      <label
                        key={o}
                        className={cn(
                          "cursor-pointer rounded-full border px-3 py-1.5 text-xs transition-colors",
                          tools[t] === o
                            ? "border-accent bg-accent/15 text-fg"
                            : "border-line text-muted hover:border-accent",
                        )}
                      >
                        <input
                          type="radio"
                          name={`tool-${t}`}
                          checked={tools[t] === o}
                          onChange={() => setIn("tools", t, o)}
                          className="sr-only"
                        />
                        {o}
                      </label>
                    ))}
                  </div>
                </div>
              ))}
            </div>
          </fieldset>
          <Choice
            name="os"
            legend="Laptop operating system"
            options={["Windows", "Mac", "Linux"]}
            value={str("os")}
            onChange={(v) => set("os", v)}
          />
          <Choice
            name="ram"
            legend="How much RAM does your laptop have?"
            options={[
              "Under 8 GB",
              "8 GB",
              "16 GB",
              "32 GB or more",
              "Don't know",
            ]}
            value={str("ram")}
            onChange={(v) => set("ram", v)}
          />
          <Choice
            name="internet"
            legend="Your internet connection"
            options={["Good", "Average", "Weak"]}
            value={str("internet")}
            onChange={(v) => set("internet", v)}
          />
          <Choice
            name="mic"
            legend="Happy to speak on the mic?"
            options={["Yes", "I prefer the chat"]}
            value={str("mic")}
            onChange={(v) => set("mic", v)}
          />
          <Field id="notes" label="Anything else we should know">
            {ta("notes", "")}
          </Field>
        </div>
      )}

      {failed ? (
        <p role="alert" className="text-sm font-medium text-stop-400">
          Sorry, that did not go through. Please try again, or email your
          answers to sales@electronics101.online.
        </p>
      ) : null}

      <div className="flex flex-wrap gap-3">
        {step > 0 && (
          <Button
            type="button"
            variant="secondary"
            onClick={() => setStep((s) => s - 1)}
          >
            Back
          </Button>
        )}
        <Button type="submit" disabled={sending}>
          {step < STEPS.length - 1
            ? "Next"
            : sending
              ? "Sending…"
              : "Send my answers"}
        </Button>
      </div>
    </form>
  );
}
