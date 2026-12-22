import type { Metadata } from "next";
import { Container, Section, SectionHead } from "@/components/ui/primitives";
import { InterestForm } from "@/components/forms/InterestForm";

export const metadata: Metadata = {
  title: "Which Workshop Do You Want Next?",
  description:
    "Choose the RF, antenna or PCB workshop you want. We plan the next live workshops from the answers. No payment.",
  alternates: { canonical: "/workshops/interest" },
};

export default function InterestPage() {
  return (
    <Section>
      <Container className="max-w-3xl">
        <SectionHead
          as="h1"
          eyebrow="Planned Workshops"
          title="Which workshop do you want next?"
          lead="Choose the topics you want. We plan the next live workshops from these answers. This is not a booking, and there is nothing to pay. Dates and prices are not fixed yet."
        />
        <div className="mt-10">
          <InterestForm />
        </div>
      </Container>
    </Section>
  );
}
