import type { Metadata } from "next";
import { workshops, upcomingWorkshops } from "@/content/workshops";
import {
  Container,
  Section,
  SectionHead,
  EmptyState,
  ButtonLink,
} from "@/components/ui/primitives";
import { WorkshopCard } from "@/components/cards";
import { Until } from "@/components/ui/Until";
import type { Workshop } from "@/content/types";

const grid = (list: Workshop[]) =>
  list.length ? (
    <div className="grid gap-6 lg:grid-cols-2">
      {list.map((w) => (
        <WorkshopCard key={w.slug} item={w} />
      ))}
    </div>
  ) : (
    <EmptyState
      title="No workshops scheduled right now"
      body="New dates are announced here and on the community channels first."
      action={<ButtonLink href="/workshops/interest">Choose the next one</ButtonLink>}
    />
  );

export const metadata: Metadata = {
  title: "Live Workshops",
  description:
    "Live, hands-on RF, antenna, HFSS and PCB workshops with study material, model files and a certificate.",
  alternates: { canonical: "/workshops" },
};

export default function WorkshopsPage() {
  const upcoming = upcomingWorkshops();
  const past = workshops.filter((w) => !upcoming.includes(w));

  return (
    <>
      <Section className="pb-0">
        <Container wide>
          <SectionHead as="h1"
            eyebrow="Live Workshops"
            title="Small cohorts, real tools, work you keep"
            lead="Every workshop is live rather than recorded, so you can ask the question that is actually blocking you. Material and model files are yours afterwards."
          />
        </Container>
      </Section>

      <Section>
        <Container wide>
          <h2 className="text-sm font-semibold uppercase tracking-[0.2em] text-accent">
            Upcoming
          </h2>
          <div className="mt-8">
            <Until day={upcoming.find((w) => w.closedFrom)?.closedFrom} after={grid(upcoming.filter((w) => !w.closedFrom))}>
              {grid(upcoming)}
            </Until>
          </div>
          <div className="mt-10 flex flex-wrap items-center justify-between gap-6 rounded-2xl border border-accent/40 bg-accent/5 p-6">
            <div>
              <h2 className="text-xl font-bold">Which workshop do you want next?</h2>
              <p className="mt-1 text-sm text-muted">Choose from six planned topics. There is nothing to pay.</p>
            </div>
            <ButtonLink href="/workshops/interest">Tell us your choice</ButtonLink>
          </div>
        </Container>
      </Section>

      {past.length ? (
        <Section tone="subtle">
          <Container wide>
            <h2 className="text-sm font-semibold uppercase tracking-[0.2em] text-faint">
              Past sessions
            </h2>
            <div className="mt-8 grid gap-6 lg:grid-cols-2">
              {past.map((w) => (
                <WorkshopCard key={w.slug} item={w} />
              ))}
            </div>
          </Container>
        </Section>
      ) : null}
    </>
  );
}
