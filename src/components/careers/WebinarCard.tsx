"use client";

import { ButtonLink, Card } from "@/components/ui/primitives";
import { webinar } from "@/content/careers";
import { useToday } from "./useToday";

/** The next career webinar. After its day, the card says that the next date is not fixed. */
export function WebinarCard() {
  const past = webinar.day < useToday();
  return (
    <Card className="self-start p-6">
      <h2 className="text-xl font-bold">{past ? "Next career webinar" : "First career webinar"}</h2>
      {past ? (
        <p className="mt-3 text-muted">The date is not fixed yet. Register and tell us what you need the most help with.</p>
      ) : (
        <>
          <p className="mt-3 text-lg font-semibold text-accent">
            <time dateTime={webinar.startsAt}>{webinar.label}</time>
          </p>
          <p className="mt-3 text-muted">
            Free, live and online, with the RF and microwave engineer who teaches at Electronics 101. To join, register and
            tick the email updates box. We will email you the joining link before the webinar.
          </p>
          <p className="mt-3 text-muted">
            Tell us in the form what you need the most help with. We will use your answers to choose the topic.
          </p>
        </>
      )}
      <ButtonLink href="/rf-career-connect/register" variant="secondary" className="mt-5">
        {past ? "Register and suggest a topic" : "Register for the webinar"}
      </ButtonLink>
    </Card>
  );
}
