import type { Metadata } from "next";
import Link from "next/link";
import { Badge, Bullets, ButtonLink, Card, Container, Section, SectionHead } from "@/components/ui/primitives";
import { Reveal } from "@/components/ui/Reveal";

/*
 * Recordings of the RF & Microwave Antenna Design workshop (5–6 Dec 2026), on sale from 2026-12-08.
 * Sold with the files only (user, 2026-12-08). Promotions link here, never to the payment links (user, 2026-12-08).
 * Prices agreed 2026-12-07; limited to 50 buyers (user, 2026-12-08).
 */

const PAGE = "/workshops/rf-recordings";
const TITLE = "RF & Microwave Antenna Design: Workshop Recordings";
const SUMMARY =
  "Full recordings of the live 2-day workshop (5–6 Dec 2026), with the HFSS project files, handout PDFs and slides. Watch at your own pace.";

export const metadata: Metadata = {
  title: TITLE,
  description: SUMMARY,
  alternates: { canonical: PAGE },
  openGraph: { title: `${TITLE} · Electronics 101`, description: SUMMARY, url: PAGE, images: ["/images/og-default.jpg"] },
};

const covers = [
  "RF basics: S-parameters, VSWR and 50 Ω lines, and why 50 Ω",
  "Transmission lines and λ/4 matching",
  "Radiation and wave propagation: near field vs far field",
  "Microstrip patch antenna design in HFSS",
  "Reading S11, VSWR, gain and the radiation pattern",
  "The simulation mistakes that give confident wrong answers",
];

const included = [
  "Day 1 and Day 2 recordings, watch any time",
  "HFSS project files",
  "Handout PDFs and slides",
  "Access link emailed within 24 hours of payment",
];

const tiers = [
  {
    label: "Student",
    forWho: "Currently enrolled students. We may ask for a student ID or college email.",
    inr: "₹299",
    href: "https://rzp.io/rzp/sUbVU6Af",
  },
  {
    label: "Professional",
    forWho: "Working engineers, researchers and faculty.",
    inr: "₹699",
    href: "https://rzp.io/rzp/EQjbPP8r",
  },
];

const PAYPAL = "https://www.paypal.com/ncp/payment/G6FFA55SFQR5G";

const terms = [
  "This is a digital product. The access link goes to the email you enter, so check it carefully.",
  "Access is for you only. Do not share, redistribute or re-upload the recordings or files.",
  "No refunds once the access link has been sent. If you paid twice, or have no access within 48 hours, email sales@electronics101.online for a full refund or a fix.",
  "Student prices need a valid student ID or college email, which we may ask for.",
  "The recordings show the live sessions as taught; the content is not updated afterwards.",
  "Independent programme, not affiliated with Ansys. Ansys and HFSS are trademarks of ANSYS, Inc.",
];

export default function RfRecordingsPage() {
  return (
    <>
      <Section className="pb-0">
        <Container>
          <p className="mb-6 text-sm">
            <Link href="/workshops" className="text-faint transition-colors hover:text-accent">
              ← Workshops
            </Link>
          </p>
          <div className="flex flex-wrap gap-2">
            <Badge tone="accent">Recordings</Badge>
            <Badge tone="ok">Files included</Badge>
            <Badge>Only 50 seats</Badge>
          </div>
          <div className="mt-6">
            <SectionHead as="h1" title={TITLE} lead={SUMMARY} />
          </div>
        </Container>
      </Section>

      <Section>
        <Container>
          <div className="grid gap-10 lg:grid-cols-2">
            <Reveal>
              <h2 className="text-2xl font-bold">What the recordings cover</h2>
              <div className="mt-5">
                <Bullets items={covers} />
              </div>
            </Reveal>
            <Reveal>
              <h2 className="text-2xl font-bold">What you get</h2>
              <div className="mt-5">
                <Bullets items={included} />
              </div>
            </Reveal>
          </div>
        </Container>
      </Section>

      <Section tone="subtle" id="buy">
        <Container>
          <SectionHead eyebrow="Get the recordings" title="Choose your access" lead="Only 50 seats. One price per option, files included." />
          <div className="mt-10 grid gap-6 lg:grid-cols-2">
            {tiers.map((t) => (
              <Reveal key={t.label}>
                <Card className="flex h-full flex-col p-6">
                  <h3 className="text-xl font-bold">{t.label}</h3>
                  <p className="mt-1 text-sm text-muted">{t.forWho}</p>
                  <p className="mt-6 text-3xl font-bold tabular">{t.inr}</p>
                  <p className="mt-1 text-xs text-faint">Recordings + files · India (Razorpay)</p>
                  <div className="mt-auto pt-6">
                    <ButtonLink href={t.href} external size="lg" className="w-full">
                      Buy as {t.label}
                    </ButtonLink>
                  </div>
                </Card>
              </Reveal>
            ))}
          </div>
          <Reveal>
            <Card className="mt-6 flex flex-col items-start gap-4 p-6 sm:flex-row sm:items-center sm:justify-between">
              <div>
                <h3 className="text-xl font-bold">Outside India</h3>
                <p className="mt-1 text-sm text-muted">US$24 · recordings + files · card, PayPal or Apple Pay</p>
              </div>
              <ButtonLink href={PAYPAL} external variant="secondary" size="lg">
                Pay US$24.00 with PayPal
              </ButtonLink>
            </Card>
          </Reveal>
        </Container>
      </Section>

      <Section>
        <Container>
          <h2 className="text-2xl font-bold">Terms</h2>
          <ol className="mt-5 max-w-3xl list-decimal space-y-2 pl-5 text-sm text-muted">
            {terms.map((t) => (
              <li key={t}>{t}</li>
            ))}
          </ol>
          <p className="mt-6 text-sm text-muted">
            Questions:{" "}
            <a href="mailto:sales@electronics101.online" className="underline transition-colors hover:text-accent">
              sales@electronics101.online
            </a>
          </p>
        </Container>
      </Section>
    </>
  );
}
