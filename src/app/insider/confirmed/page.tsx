import type { Metadata } from "next";
import { Container, Section } from "@/components/ui/primitives";
import { ConfirmedMessage } from "@/components/insider/ConfirmedMessage";

export const metadata: Metadata = {
  title: "Subscription confirmed",
  robots: { index: false },
  alternates: { canonical: "/insider/confirmed" },
};

export default function ConfirmedPage() {
  return (
    <Section>
      <Container>
        <ConfirmedMessage />
      </Container>
    </Section>
  );
}
