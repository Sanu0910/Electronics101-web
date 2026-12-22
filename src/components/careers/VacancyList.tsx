"use client";

import { useSyncExternalStore } from "react";
import { Badge, Bullets, Card, EmptyState, buttonClass } from "@/components/ui/primitives";
import { CAREERS_API, vacancies } from "@/content/careers";
import { formatDate } from "@/lib/utils";

/**
 * Today's date in India as YYYY-MM-DD. The page is built once and served for
 * weeks, so the browser decides which deadlines have passed. During the build
 * the value is empty and every vacancy is in the HTML.
 */
const today = () => new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Kolkata" }).format(new Date());
const never = () => () => {};

/** Counts the click. It sends the vacancy id only, and a failure changes nothing for the visitor. */
const countClick = (id: string) => {
  fetch(`${CAREERS_API}/click`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ id }),
    keepalive: true,
  }).catch(() => {});
};

export function VacancyList() {
  const day = useSyncExternalStore(never, today, () => "");
  const open = vacancies.filter((v) => !v.deadline || v.deadline >= day);

  if (!open.length) {
    return (
      <EmptyState
        title="No checked vacancies at the moment"
        body="We add a vacancy only after we read the employer's own notice. Come back soon, or register and choose email updates."
      />
    );
  }

  return (
    <ul className="grid gap-6 lg:grid-cols-2">
      {open.map((v) => (
        <li key={v.id}>
          <Card className="flex h-full flex-col p-6">
            <div className="flex flex-wrap gap-2">
              <Badge tone="ok">Checked {formatDate(v.checkedOn)}</Badge>
              <Badge>{v.type}</Badge>
              <Badge>{v.location}</Badge>
            </div>
            <h3 className="mt-4 text-xl font-bold">{v.title}</h3>
            <p className="mt-1 font-semibold text-accent">{v.employer}</p>
            {v.pay ? <p className="mt-3 text-sm font-semibold">{v.pay}</p> : null}
            <div className="mt-4 flex-1 text-sm">
              <Bullets items={v.eligibility} />
              {v.apply ? <p className="mt-4 text-muted">{v.apply}</p> : null}
            </div>
            <div className="mt-6 flex flex-wrap items-center justify-between gap-4 border-t border-line pt-5">
              <p className="text-sm text-muted">
                {v.deadline ? (
                  <>
                    Last date: <time dateTime={v.deadline}>{formatDate(v.deadline)}</time>
                  </>
                ) : (
                  "No last date in the notice"
                )}
              </p>
              <a
                href={v.href}
                target="_blank"
                rel="noopener noreferrer"
                onClick={() => countClick(v.id)}
                className={buttonClass("primary", "md")}
              >
                Read the official notice
                <span className="sr-only"> for {v.title} (opens in a new tab)</span>
              </a>
            </div>
          </Card>
        </li>
      ))}
    </ul>
  );
}
