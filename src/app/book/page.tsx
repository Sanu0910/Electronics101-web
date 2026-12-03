import type { Metadata } from "next";
import { Card, Container, Section } from "@/components/ui/primitives";

/*
 * Signals & Systems book: taken offline (user, 2026-12-03: "take the book offline").
 * The pre-order page, buy buttons, banner, menu links and free chapter are removed; this page stays so links
 * already posted on social media land somewhere. The full pre-order page is in git history (commit before this one).
 */

export const metadata: Metadata = {
  title: "Signals & Systems book",
  description: "The Electronics 101 Signals & Systems book is not available right now.",
  alternates: { canonical: "/book" },
  robots: { index: false, follow: true },
};

export default function BookPage() {
  return (
    <Section>
      <Container>
        <Card className="mx-auto max-w-2xl p-10 text-center">
          <h1 className="text-3xl font-bold tracking-tight sm:text-4xl">Signals &amp; Systems book</h1>
          <p className="mt-6 text-lg">The book is not available right now.</p>
          <p className="mt-4 text-muted">
            Already bought it? Your copy is safe. For anything about your order, write to{" "}
            <a className="text-accent underline" href="mailto:sales@electronics101.online">sales@electronics101.online</a>{" "}
            from the email you paid with.
          </p>
        </Card>
      </Container>
    </Section>
  );
}
