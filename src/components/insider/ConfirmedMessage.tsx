"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { insiderMemory } from "./topics";

const MESSAGES: Record<string, { title: string; text: string; ok: boolean }> = {
  "": {
    ok: true,
    title: "You are on the network.",
    text: "Your subscription is confirmed. A welcome email is on its way. You get emails only about the topics you picked.",
  },
  expired: { ok: false, title: "This link has expired.", text: "Confirmation links work for 48 hours. Subscribe again to get a new link." },
  invalid: { ok: false, title: "This link is not valid.", text: "Copy the whole link from the email, or subscribe again to get a new link." },
  error: { ok: false, title: "Something went wrong.", text: "We could not confirm your subscription. Click the link in the email again in a few minutes." },
};

/** The worker redirects here after a confirm click, with ?status=expired|invalid|error on failure. */
export function ConfirmedMessage() {
  const [status, setStatus] = useState<string | null>(null);
  useEffect(() => {
    const s = new URLSearchParams(window.location.search).get("status") || "";
    const known = s in MESSAGES ? s : "invalid";
    if (known === "") insiderMemory.subscribed();
    // eslint-disable-next-line react-hooks/set-state-in-effect -- the query string is only readable in the browser
    setStatus(known);
  }, []);

  if (status === null) return <div className="min-h-[18rem]" />;
  const m = MESSAGES[status];
  return (
    <div className="insider-rise mx-auto flex min-h-[18rem] max-w-xl flex-col items-center gap-4 text-center">
      {m.ok ? (
        <svg aria-hidden="true" width="84" height="84" viewBox="0 0 84 84" fill="none">
          <circle cx="42" cy="42" r="38" stroke="rgb(34 211 238 / .2)" strokeWidth="2" />
          <circle className="insider-draw" cx="42" cy="42" r="25" stroke="#22D3EE" strokeWidth="2.5" />
          <path className="insider-draw" d="M30 43l8 8 16-17" stroke="#22D3EE" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
      ) : null}
      <p className="font-mono text-xs tracking-[0.14em] text-accent">ELECTRONICS 101 · INSIDER NETWORK</p>
      <h1 className="text-3xl font-bold sm:text-4xl">{m.title}</h1>
      <p className="text-muted">{m.text}</p>
      <Link
        href={m.ok ? "/workshops" : "/insider"}
        className="mt-2 inline-flex h-12 items-center rounded-xl bg-accent px-6 font-semibold text-accent-fg"
      >
        {m.ok ? "See the workshops" : "Subscribe again"}
      </Link>
    </div>
  );
}
