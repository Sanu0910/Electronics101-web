import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { getWorkshop, workshops } from "@/content/workshops";
import { Container, Section, SectionHead } from "@/components/ui/primitives";
import { SurveyForm } from "@/components/forms/SurveyForm";
import { formatStart } from "@/lib/utils";

type Params = { params: Promise<{ slug: string }> };

export function generateStaticParams() {
  return workshops.map((w) => ({ slug: w.slug }));
}

export async function generateMetadata({ params }: Params): Promise<Metadata> {
  const { slug } = await params;
  const item = getWorkshop(slug);
  if (!item) return { title: "Workshop not found" };
  return {
    title: `Pre-workshop survey · ${item.title}`,
    description: `A short survey for registered participants of ${item.title}, so the sessions fit the people in them.`,
    // For registered participants only: keep it out of search results.
    robots: { index: false, follow: false },
  };
}

export default async function SurveyPage({ params }: Params) {
  const { slug } = await params;
  const item = getWorkshop(slug);
  if (!item) notFound();

  const topics = item.days?.flatMap((d) => d.points) ?? item.topics ?? [];
  const antenna = item.domains.includes("Antenna");

  return (
    <Section>
      <Container>
        <SectionHead
          as="h1"
          eyebrow="Pre-workshop survey"
          title={item.title}
          lead={`About 4 minutes. Your answers shape the examples, the pace and the hands-on parts of the session starting ${formatStart(item)}. Only your name, email and skill levels are required.`}
        />
        <div className="mt-12 max-w-3xl">
          <SurveyForm workshop={item.slug} workshopTitle={item.title} topics={topics} antenna={antenna} />
        </div>
      </Container>
    </Section>
  );
}
