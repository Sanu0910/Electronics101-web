"use client";

import { useEffect, useRef, useState } from "react";
import { Field, inputClass } from "./Field";
import { Button } from "@/components/ui/primitives";
import { site } from "@/config/site";
import { CAREERS_API } from "@/content/careers";

const CATEGORIES = [
  "General enquiry",
  "Course enquiry",
  "Workshop enquiry",
  "Corporate training",
  "Engineering services",
  "Mentorship",
  "Collaboration",
] as const;

type Errors = Partial<Record<"name" | "email" | "category" | "message", string>>;

/**
 * The enquiry form.
 *
 * The careers worker (infrastructure/new-services/careers) emails each message
 * to the contact inbox and stores it for 12 months. If it fails, the visitor is told and
 * their text stays in the form. CATEGORIES must match the worker's list.
 */
export function ContactForm({ defaultTopic }: { defaultTopic?: string }) {
  const [errors, setErrors] = useState<Errors>({});
  const [sending, setSending] = useState(false);
  const [sent, setSent] = useState(false);
  const [problem, setProblem] = useState("");
  // When the form appeared: the worker treats a form sent in under 3 s as a bot.
  const shownAt = useRef(0);
  useEffect(() => {
    shownAt.current = Date.now();
  }, [sent]);

  const validate = (data: FormData): Errors => {
    const next: Errors = {};
    const name = String(data.get("name") ?? "").trim();
    const email = String(data.get("email") ?? "").trim();
    const category = String(data.get("category") ?? "").trim();
    const message = String(data.get("message") ?? "").trim();

    if (name.length < 2) next.name = "Please enter your name.";
    // deliberately permissive: the only reliable email test is sending one
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email))
      next.email = "Please enter an email address we can reply to.";
    if (!category) next.category = "Please choose what this is about.";
    if (message.length < 20)
      next.message =
        "Please give us a little more detail — at least a couple of sentences.";
    return next;
  };

  const submit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const form = e.currentTarget;
    const data = new FormData(form);
    const found = validate(data);
    setErrors(found);
    setProblem("");

    if (Object.keys(found).length) {
      // move focus to the first problem rather than leaving the user hunting
      const firstId = Object.keys(found)[0];
      form.querySelector<HTMLElement>(`#${firstId}`)?.focus();
      return;
    }

    setSending(true);
    const text = (key: string) => String(data.get(key) ?? "").trim();
    try {
      const r = await fetch(`${CAREERS_API}/contact`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: text("name"),
          email: text("email"),
          whatsapp: text("whatsapp"),
          category: text("category"),
          topic: text("topic"),
          message: text("message"),
          hp: text("website"),
          ms: Date.now() - shownAt.current,
        }),
      });
      const answer = (await r.json().catch(() => ({}))) as { ok?: boolean; error?: string; errors?: Errors };
      if (r.ok && answer.ok) {
        setSent(true);
      } else {
        setErrors(answer.errors ?? {});
        setProblem(answer.error ?? `We could not send your message. Email us at ${site.email}.`);
      }
    } catch {
      setProblem(`We could not reach the server. Your message is still here. Try again, or email us at ${site.email}.`);
    } finally {
      setSending(false);
    }
  };

  if (sent) {
    return (
      <div
        role="status"
        aria-live="polite"
        className="rounded-2xl border border-accent/40 bg-accent/10 p-8"
      >
        <h2 className="text-xl font-bold">Thank you. Your message is sent.</h2>
        <p className="mt-3 text-muted">
          A person reads it and replies to your email address within two working
          days.
        </p>
        <Button variant="secondary" className="mt-6" onClick={() => setSent(false)}>
          Write Another
        </Button>
      </div>
    );
  }

  return (
    <form onSubmit={submit} noValidate className="relative space-y-6">
      <div className="grid gap-6 sm:grid-cols-2">
        <Field id="name" label="Name" required error={errors.name}>
          <input
            id="name"
            name="name"
            type="text"
            autoComplete="name"
            placeholder="Your name…"
            aria-invalid={Boolean(errors.name)}
            aria-describedby={errors.name ? "name-error" : undefined}
            className={inputClass(Boolean(errors.name))}
          />
        </Field>

        <Field id="email" label="Email" required error={errors.email}>
          <input
            id="email"
            name="email"
            type="email"
            inputMode="email"
            autoComplete="email"
            spellCheck={false}
            placeholder="you@example.com"
            aria-invalid={Boolean(errors.email)}
            aria-describedby={errors.email ? "email-error" : undefined}
            className={inputClass(Boolean(errors.email))}
          />
        </Field>

        <Field id="whatsapp" label="WhatsApp" hint="Only if you would rather be reached there.">
          <input
            id="whatsapp"
            name="whatsapp"
            type="tel"
            inputMode="tel"
            autoComplete="tel"
            spellCheck={false}
            placeholder="+91 98765 43210"
            className={inputClass()}
          />
        </Field>

        <Field id="category" label="What is this about?" required error={errors.category}>
          <select
            id="category"
            name="category"
            defaultValue={defaultTopic && CATEGORIES.includes(defaultTopic as never) ? defaultTopic : ""}
            aria-invalid={Boolean(errors.category)}
            aria-describedby={errors.category ? "category-error" : undefined}
            // explicit colours: a native select inherits the OS theme otherwise
            style={{ backgroundColor: "var(--bg-elevated)", color: "var(--fg)" }}
            className={inputClass(Boolean(errors.category))}
          >
            <option value="">Choose one…</option>
            {CATEGORIES.map((c) => (
              <option key={c} value={c}>
                {c}
              </option>
            ))}
          </select>
        </Field>
      </div>

      <Field
        id="message"
        label="Message"
        required
        error={errors.message}
        hint="What are you trying to do, and where are you stuck?"
      >
        <textarea
          id="message"
          name="message"
          rows={6}
          maxLength={5000}
          placeholder="Describe the problem rather than the solution…"
          aria-invalid={Boolean(errors.message)}
          aria-describedby={errors.message ? "message-error" : "message-hint"}
          className={inputClass(Boolean(errors.message))}
        />
      </Field>

      {/* Honeypot: hidden from people and screen readers; bots fill it. */}
      <div aria-hidden="true" className="absolute -left-[9999px] h-px w-px overflow-hidden">
        <label>
          Website
          <input name="website" tabIndex={-1} autoComplete="off" />
        </label>
      </div>

      {defaultTopic ? (
        <input type="hidden" name="topic" value={defaultTopic} />
      ) : null}

      <div className="flex flex-wrap items-center gap-4">
        {/* stays enabled until the request actually starts */}
        <Button type="submit" size="lg" disabled={sending}>
          {sending ? "Sending…" : "Send Enquiry"}
        </Button>
        <p className="text-xs text-faint">
          Expect a reply within two working days.
        </p>
      </div>
      <p role="alert" className="text-sm font-medium text-stop-400">
        {problem}
      </p>
    </form>
  );
}
