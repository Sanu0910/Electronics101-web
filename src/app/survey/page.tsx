import type { Metadata } from "next";
import { workshops } from "@/content/workshops";
import { Container, Section, SectionHead } from "@/components/ui/primitives";
import { SurveyForm, type SurveyWorkshop } from "@/components/forms/SurveyForm";
import { formatStart } from "@/lib/utils";

export const metadata: Metadata = {
  title: "Pre-workshop survey",
  description: "A short survey for registered workshop participants, so each session fits the people in it.",
  // One common link sent to registered participants: keep it out of search results.
  robots: { index: false, follow: false },
};

/* Workshops still running or ahead, as of the build. A workshop stays listed
   for 3 days after it ends, so a late answer still has somewhere to go. */
const GRACE_MS = 3 * 24 * 60 * 60 * 1000;

function currentWorkshops(now = Date.now()): SurveyWorkshop[] {
  return workshops
    .filter((w) => new Date(w.endsAt ?? w.startsAt).getTime() + GRACE_MS > now)
    .sort((a, b) => new Date(a.startsAt).getTime() - new Date(b.startsAt).getTime())
    .map((w) => ({
      slug: w.slug,
      title: w.title,
      when: formatStart(w),
      topics: w.days?.flatMap((d) => d.points) ?? w.topics ?? [],
      antenna: w.domains.includes("Antenna"),
    }));
}

export default function SurveyPage() {
  const list = currentWorkshops();

  return (
    <Section>
      <Container>
        <SectionHead
          as="h1"
          eyebrow="Pre-workshop survey"
          title="Help us shape your workshop"
          lead="About 4 minutes. Your answers go straight to the instructor and decide the examples, the pace and the hands-on parts of your session. Only the workshop, your name, email and skill levels are required."
        />
        <div className="mt-12 max-w-3xl">
          <SurveyForm workshops={list} />
        </div>
      </Container>
    </Section>
  );
}
