import type { Metadata } from "next";
import { Container, Section, SectionHead } from "@/components/ui/primitives";
import { RegisterForm } from "@/components/careers/RegisterForm";

export const metadata: Metadata = {
  title: "Register for RF Career Connect",
  description: "Free registration for final-year students and new graduates who want to work in RF engineering.",
  alternates: { canonical: "/rf-career-connect/register" },
};

export default function RegisterPage() {
  return (
    <Section>
      <Container className="max-w-3xl">
        <SectionHead
          as="h1"
          eyebrow="RF Career Connect"
          title="Register for free"
          lead="It takes about two minutes. We do not ask for your phone number, your CV or any ID."
        />
        <div className="mt-10">
          <RegisterForm />
        </div>
      </Container>
    </Section>
  );
}
