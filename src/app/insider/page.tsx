import type { Metadata } from "next";
import { Container, Section, SectionHead } from "@/components/ui/primitives";
import { InsiderSignup } from "@/components/insider/InsiderSignup";

export const metadata: Metadata = {
  title: "Insider Network",
  description:
    "Get Electronics 101 updates by email: new workshops, courses, free RF tools, books and tutorials. Pick your topics. Unsubscribe anytime.",
  alternates: { canonical: "/insider" },
};

export default function InsiderPage() {
  return (
    <Section>
      <Container>
        <SectionHead
          as="h1"
          eyebrow="Insider Network"
          title="Stay ahead of the circuit."
          lead="Discover new engineering workshops, practical RF resources, free tools and learning opportunities. Get the important updates directly in your inbox."
        />
        <div className="mt-10 rounded-[1.25rem] border border-white/12 bg-[linear-gradient(180deg,rgb(20_32_51/0.94),rgb(11_17_32/0.97))] p-5 text-white sm:p-10">
          <InsiderSignup />
        </div>
      </Container>
    </Section>
  );
}
