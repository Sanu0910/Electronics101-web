"use client";

import { useState } from "react";
import { InsiderForm } from "./InsiderForm";

/** The /insider page form: same form as the popup, with an inline "check your inbox" result. */
export function InsiderSignup() {
  const [done, setDone] = useState(false);
  if (done) {
    return (
      <div role="status" className="insider-rise flex flex-col items-center gap-3 py-6 text-center">
        <p className="font-mono text-xs tracking-[0.14em] text-signal-400">ALMOST THERE</p>
        <h2 className="text-2xl font-bold">Check your inbox.</h2>
        <p className="max-w-md text-mist-400">
          We sent you a confirmation email. Click the link in it to join the network. The link works for 48 hours.
        </p>
      </div>
    );
  }
  return (
    <>
      <p className="mb-5 font-mono text-xs tracking-[0.14em] text-signal-400">CHOOSE YOUR TOPICS</p>
      <InsiderForm page="/insider" onDone={() => setDone(true)} />
    </>
  );
}
