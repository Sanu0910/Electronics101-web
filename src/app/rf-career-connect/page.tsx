import type { Metadata } from "next";
import Link from "next/link";
import { Bullets, ButtonLink, Card, Container, Section, SectionHead } from "@/components/ui/primitives";
import { Accordion } from "@/components/ui/Accordion";
import { VacancyList } from "@/components/careers/VacancyList";
import { CAREERS_EMAIL, faq, tracks } from "@/content/careers";
import { site } from "@/config/site";

const description =
  "Free career support for fresh electronics engineers in India who want to work in RF, microwave and antenna engineering. Checked vacancies, free learning and career webinars.";

export const metadata: Metadata = {
  title: "RF Career Connect",
  description,
  alternates: { canonical: "/rf-career-connect" },
  openGraph: {
    title: "RF Career Connect: free career support for new RF engineers",
    description,
    url: "/rf-career-connect",
    images: [{ url: "/images/og-default.jpg", width: 1200, height: 630, alt: site.name }],
  },
};

const freeLearning = [
  { title: "Learning series", body: "RF, antennas and electronics, one short episode at a time.", href: "/series" },
  { title: "Design calculators", body: "Filters, antennas, microstrip lines and the Smith chart, in your browser.", href: "/tools" },
  { title: "RF resource library", body: "Selected reading, courses and free solvers.", href: "/resources" },
];

export default function CareerConnectPage() {
  return (
    <>
      <Section className="relative overflow-hidden">
        <span
          aria-hidden="true"
          className="pointer-events-none absolute -top-40 left-1/2 size-[36rem] -translate-x-1/2 rounded-full bg-accent/10 blur-3xl"
        />
        <Container className="relative">
          <div className="max-w-3xl">
            <p className="mb-3 text-sm font-semibold uppercase tracking-[0.2em] text-accent">RF Career Connect</p>
            <h1 className="text-4xl font-bold tracking-tight sm:text-5xl">Your RF career starts here.</h1>
            <p className="mt-5 text-lg text-muted">
              Free career support for final-year students and new graduates in India who want to work in RF, microwave and
              antenna engineering.
            </p>
            <div className="mt-8 flex flex-wrap gap-3">
              <ButtonLink href="/rf-career-connect/register" size="lg">
                Register for free
              </ButtonLink>
              <ButtonLink href="#vacancies" variant="secondary" size="lg">
                See the vacancies
              </ButtonLink>
            </div>
            <p className="mt-6 text-sm text-muted">
              We do not guarantee a job or an interview. We never ask for money for a referral.
            </p>
          </div>
        </Container>
      </Section>

      <Section id="vacancies" tone="subtle">
        <Container>
          <SectionHead
            title="Vacancies we have checked"
            lead="We read the employer's own notice before we add a vacancy. You apply directly to the employer."
          />
          <div className="mt-10">
            <VacancyList />
          </div>
          <p className="mt-8 text-sm text-muted">
            These employers do not work with Electronics 101 and do not support this programme. For RF salaries, skills and
            roles for experienced engineers, see the{" "}
            <Link href="/jobs" className="text-accent underline">
              RF jobs page
            </Link>
            .
          </p>
        </Container>
      </Section>

      <Section>
        <Container>
          <div className="grid gap-12 lg:grid-cols-2">
            <div>
              <SectionHead title="What you get" />
              <div className="mt-6">
                <Bullets
                  items={[
                    "A short list of entry-level vacancies, each one read by us on the date shown",
                    "Free live career webinars on resumes, projects and technical interviews",
                    "An email when a webinar has a date or a vacancy is new, only if you ask for it",
                  ]}
                />
              </div>
            </div>
            <Card className="self-start p-6">
              <h2 className="text-xl font-bold">First career webinar</h2>
              <p className="mt-3 text-muted">
                The date is not fixed yet. Register and tell us what you need the most help with. We will use your answers to
                choose the topic.
              </p>
              <ButtonLink href="/rf-career-connect/register" variant="secondary" className="mt-5">
                Register and suggest a topic
              </ButtonLink>
            </Card>
          </div>
        </Container>
      </Section>

      <Section tone="subtle">
        <Container>
          <SectionHead
            title="Seven ways into RF"
            lead="Choose up to three when you register. You do not need every tool for every track."
          />
          <ul className="mt-10 grid gap-x-10 sm:grid-cols-2">
            {tracks.map((t) => (
              <li key={t.id} className="border-t border-line py-5">
                <h3 className="font-bold">{t.title}</h3>
                <p className="mt-1 text-sm text-muted">{t.detail}</p>
              </li>
            ))}
          </ul>
        </Container>
      </Section>

      <Section>
        <Container>
          <SectionHead title="Learn while you apply" lead="All of this is free and needs no registration." />
          <div className="mt-10 grid gap-6 md:grid-cols-3">
            {freeLearning.map((f) => (
              <Card key={f.href} interactive className="relative p-6">
                <h3 className="text-lg font-bold">
                  <Link href={f.href} className="after:absolute after:inset-0">
                    {f.title}
                  </Link>
                </h3>
                <p className="mt-2 text-sm text-muted">{f.body}</p>
              </Card>
            ))}
          </div>
          <p className="mt-8 text-sm text-muted">
            Electronics 101 also runs{" "}
            <Link href="/workshops" className="text-accent underline">
              paid workshops
            </Link>
            . They are optional. You do not need one to use RF Career Connect.
          </p>
        </Container>
      </Section>

      <Section tone="subtle">
        <Container>
          <SectionHead title="Questions" />
          <div className="mt-10">
            <Accordion items={faq.map((f, i) => ({ id: `faq-${i}`, title: f.q, body: <p className="text-muted">{f.a}</p> }))} />
          </div>
          <p className="mt-8 text-sm text-muted">
            Another question, or a vacancy that is wrong? Email{" "}
            <a href={`mailto:${CAREERS_EMAIL}`} className="text-accent underline">
              {CAREERS_EMAIL}
            </a>
            . See also the{" "}
            <Link href="/rf-career-connect/privacy" className="text-accent underline">
              privacy notice
            </Link>
            .
          </p>
        </Container>
      </Section>
    </>
  );
}
