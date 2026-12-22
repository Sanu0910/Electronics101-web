"use client";

import { useState, useSyncExternalStore } from "react";
import { ButtonLink, Card } from "@/components/ui/primitives";

/*
 * Visitors see only the price for their region (user, 2026-12-22). The region is a guess from
 * the device time zone, so the link below the prices always leads to the other option.
 */

type Region = "india" | "abroad";

const tiers = [
  {
    label: "Student",
    forWho: "Currently enrolled students. We may ask for a student ID or college email.",
    inr: "₹299",
    href: "https://rzp.io/rzp/sUbVU6Af",
  },
  {
    label: "Professional",
    forWho: "Working engineers, researchers and faculty.",
    inr: "₹699",
    href: "https://rzp.io/rzp/EQjbPP8r",
  },
];

const PAYPAL = "https://www.paypal.com/ncp/payment/G6FFA55SFQR5G";

const never = () => () => {};
const guess = (): Region =>
  ["Asia/Kolkata", "Asia/Calcutta"].includes(Intl.DateTimeFormat().resolvedOptions().timeZone) ? "india" : "abroad";

export function BuyOptions() {
  // Empty in the built HTML: no price shows until the browser knows the region.
  const guessed = useSyncExternalStore<Region | "">(never, guess, () => "");
  const [chosen, setChosen] = useState<Region | "">("");
  const region = chosen || guessed;

  if (!region)
    return (
      <div className="mt-10 min-h-64">
        <noscript>
          Turn on JavaScript to see the payment options, or email sales@electronics101.online.
        </noscript>
      </div>
    );

  return (
    <>
      {region === "india" ? (
        <div className="mt-10 grid gap-6 lg:grid-cols-2">
          {tiers.map((t) => (
            <Card key={t.label} className="flex h-full flex-col p-6">
              <h3 className="text-xl font-bold">{t.label}</h3>
              <p className="mt-1 text-sm text-muted">{t.forWho}</p>
              <p className="mt-6 text-3xl font-bold tabular">{t.inr}</p>
              <p className="mt-1 text-xs text-faint">Recordings + files · India (Razorpay)</p>
              <div className="mt-auto pt-6">
                <ButtonLink href={t.href} external size="lg" className="w-full">
                  Buy as {t.label}
                </ButtonLink>
              </div>
            </Card>
          ))}
        </div>
      ) : (
        <Card className="mt-10 flex flex-col items-start gap-4 p-6 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h3 className="text-xl font-bold">Outside India</h3>
            <p className="mt-1 text-sm text-muted">US$24 · recordings + files · card, PayPal or Apple Pay</p>
          </div>
          <ButtonLink href={PAYPAL} external size="lg">
            Pay US$24.00 with PayPal
          </ButtonLink>
        </Card>
      )}
      <button
        type="button"
        onClick={() => setChosen(region === "india" ? "abroad" : "india")}
        className="mt-6 text-sm text-muted underline transition-colors hover:text-accent"
      >
        {region === "india" ? "Paying from another country?" : "Paying from India?"}
      </button>
    </>
  );
}
