import type { Metadata } from "next";
import Image from "next/image";
import type { ReactNode } from "react";
import { asset } from "@/lib/paths";
import { Badge, ButtonLink, Card, Container, Section, SectionHead } from "@/components/ui/primitives";
import { ABROAD, INDIA, Regional } from "@/components/ui/Regional";
import { RegionSwitch } from "@/components/ui/RegionSwitch";

/*
 * Electronics 101 – Power Electronics, complete book (user, 2026-12-24).
 * India: ₹229 on the Razorpay Payment Page. Other countries: US$7.99 through PayPal.
 * From 2026-12-26: 25 copies at this price (Razorpay + PayPal together), then ₹349 / US$9.99 (user). At 25 sales change LAUNCH, the prices and both links.
 * Every copy is a personalised PDF (name, email, order number on every page).
 */
const BUY_URL = "https://rzp.io/rzp/MUWVERlY";
const PAYPAL_URL = "https://www.paypal.com/ncp/payment/UMWAL3E5PLN7W";
const LAUNCH = <Regional india="Only 25 copies at ₹229. After that, ₹349." abroad="Only 25 copies at US$7.99. After that, US$9.99." />;
const SAMPLE = "/downloads/power-electronics-chapters-1-2-free.pdf";

export const metadata: Metadata = {
  title: "Power Electronics book for GATE EE",
  description:
    "Electronics 101 – Power Electronics: the complete book, 17 chapters, about 350 pages, from the thyristor to choppers, inverters and SMPS, with worked examples. Chapters 1 and 2 free.",
  alternates: { canonical: "/book/power-electronics" },
  openGraph: {
    title: "Electronics 101 – Power Electronics · out now",
    description: "The complete book for GATE EE and ESE: 17 chapters, about 350 pages. Chapters 1 and 2 free.",
    images: [{ url: "/images/book/power-cover.jpg", width: 720, height: 1019, alt: "Power Electronics book cover" }],
  },
};

const CHAPTERS = [
  "Introduction to Power Electronics",
  "Power Semiconductor Devices",
  "Diode Circuits",
  "Commutation Techniques",
  "Protection of Thyristors",
  "Series and Parallel Connection of Thyristors",
  "Other Thyristor Devices",
  "Power Transistors",
  "Phase Controlled Rectifiers",
  "Choppers (DC to DC Converters)",
  "Inverters",
  "AC Drives",
  "Resonant Converters",
  "High Frequency Transformers and Inductors",
  "Switching Mode Power Supply (SMPS)",
  "Workbook Exercises",
  "Fourier Series of Standard Waveforms",
];
const HALF = Math.ceil(CHAPTERS.length / 2);

const STEPS: { when: string; what: ReactNode }[] = [
  { when: "Complete", what: "All 17 chapters, about 350 pages, from the ideal switch to the SMPS." },
  { when: "Practice", what: "More than 100 worked examples, with a full chapter of workbook exercises." },
  { when: "Your copy", what: "A PDF emailed to you, with your name on every page." },
  { when: "Free sample", what: "Read chapters 1 and 2 free before you buy." },
];

const FAQ = [
  {
    q: "What exactly do I get?",
    a: "The complete book as a digital PDF, emailed to the address you give at checkout, usually within a few hours of payment.",
  },
  {
    q: "What is the personal watermark?",
    a: "Your name, email and order number are printed on every page of your copy. It makes the book yours, and it is why we ask you not to share it.",
  },
  {
    q: "Who is it for?",
    a: "GATE EE aspirants, ESE candidates, and anyone preparing Power Electronics for university exams or interviews.",
  },
  {
    q: "I found an error. What do I do?",
    a: "Write to sales@electronics101.online with the page number. We correct the book and send buyers the updated edition.",
  },
  {
    q: "I live outside India. How do I pay?",
    a: "Press 'Paying from another country?' below the price, then use the PayPal button. Your copy is emailed to your PayPal email address.",
  },
  {
    q: "I paid but haven't received it",
    a: "Check your spam folder first. Still nothing? Write to sales@electronics101.online from the email you paid with, and include your payment id.",
  },
];

export default function PowerElectronicsBookPage() {
  return (
    <>
      <Section>
        <Container wide>
          <div className="grid items-center gap-12 lg:grid-cols-[1fr_minmax(0,26rem)]">
            <div className="max-w-2xl">
              <div className="flex flex-wrap gap-2">
                <Badge tone="accent">Out now · complete book</Badge>
              </div>
              <h1 className="mt-6 text-4xl font-bold leading-[1.05] tracking-tight sm:text-5xl">
                Electronics 101 – <span className="text-accent">Power Electronics</span>
              </h1>
              <p className="mt-4 text-lg text-muted">For GATE EE and ESE</p>
              <p className="mt-6 max-w-xl text-lg">
                Power Electronics has many circuits, and each one has its own waveforms. This book takes them one at a time:
                which switch is on, where the current flows, what the output looks like, and then the formula. It began as
                handwritten GATE notes. It is now typeset, with every circuit and waveform redrawn.
              </p>

              <div className="mt-8 flex flex-wrap items-end gap-x-6 gap-y-3">
                <div className={INDIA}>
                  <p className="text-5xl font-bold tracking-tight text-accent">₹229</p>
                </div>
                <p className={`${ABROAD} text-5xl font-bold tracking-tight text-accent`}>US$7.99</p>
              </div>
              <p className="mt-3 text-lg font-semibold">{LAUNCH}</p>
              <div className="mt-6 flex flex-wrap gap-3">
                <ButtonLink href={BUY_URL} external size="lg" className={INDIA}>
                  Buy for ₹229
                </ButtonLink>
                <ButtonLink href={PAYPAL_URL} external size="lg" className={ABROAD}>
                  Buy with PayPal for US$7.99
                </ButtonLink>
                <ButtonLink href={asset(SAMPLE)!} external variant="secondary" size="lg">
                  Read chapters 1 and 2 free (PDF)
                </ButtonLink>
              </div>
              <p className="mt-4 text-sm text-muted">
                Digital PDF with your personal watermark ·{" "}
                <Regional india="UPI, cards and net banking through Razorpay" abroad="International cards and PayPal" />
              </p>
              <RegionSwitch className="mt-2" />
            </div>

            <Image
              src={asset("/images/book/power-cover.jpg")!}
              alt="Cover: Power Electronics for GATE EE and ESE, Electronics 101"
              width={720}
              height={1019}
              priority
              className="mx-auto w-full max-w-sm rounded-2xl border border-line shadow-2xl"
            />
          </div>
        </Container>
      </Section>

      <Section tone="subtle">
        <Container wide>
          <SectionHead eyebrow="What you get" title="Pay once, get the complete book" />
          <ol className="mt-10 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {STEPS.map((t) => (
              <li key={t.when}>
                <Card className="h-full p-6">
                  <p className="font-mono text-sm font-semibold uppercase tracking-wider text-accent">{t.when}</p>
                  <p className="mt-2">{t.what}</p>
                </Card>
              </li>
            ))}
          </ol>
        </Container>
      </Section>

      <Section>
        <Container wide>
          <SectionHead
            eyebrow="Inside the book"
            title="17 chapters, from the ideal switch to the SMPS"
            lead="Definitions, circuits, waveforms, derivations and worked examples, set out so that you can study first and revise later."
          />
          <div className="mt-10 grid gap-6 md:grid-cols-2">
            {[CHAPTERS.slice(0, HALF), CHAPTERS.slice(HALF)].map((part, p) => (
              <Card key={p} className="p-6">
                <ol className="space-y-1.5 text-muted">
                  {part.map((c, i) => (
                    <li key={c}>
                      <span className="mr-2 font-mono text-sm text-accent">{String(p * HALF + i + 1).padStart(2, "0")}</span>
                      {c}
                    </li>
                  ))}
                </ol>
              </Card>
            ))}
          </div>
        </Container>
      </Section>

      <Section tone="subtle">
        <Container wide>
          <SectionHead eyebrow="Look inside" title="Pages from the free chapters" lead="The free chapters are the real thing, not a teaser." />
          <div className="mt-10 grid gap-6 sm:grid-cols-2">
            {[
              ["power-p1", "Chapter 2 page: the static V-I characteristic of the SCR and the reverse blocking mode"],
              ["power-p2", "Chapter 2 page: latching current and a worked example on the minimum gate pulse width"],
            ].map(([file, alt]) => (
              <Image
                key={file}
                src={asset(`/images/book/${file}.jpg`)!}
                alt={alt}
                width={720}
                height={1019}
                className="w-full rounded-xl border border-line bg-white"
              />
            ))}
          </div>
          <div className="mt-8">
            <ButtonLink href={asset(SAMPLE)!} external variant="secondary">
              Download the free chapters (PDF, 37 pages)
            </ButtonLink>
          </div>
        </Container>
      </Section>

      <Section>
        <Container>
          <SectionHead eyebrow="Questions" title="Before you buy" />
          <dl className="mt-10 space-y-6">
            {FAQ.map((f) => (
              <div key={f.q} className="border-b border-line pb-6">
                <dt className="font-semibold">{f.q}</dt>
                <dd className="mt-2 text-muted">{f.a}</dd>
              </div>
            ))}
          </dl>
          <Card className="mt-12 p-8 text-center">
            <p className="text-2xl font-bold">
              <Regional india="₹229" abroad="US$7.99" /> · complete book
            </p>
            <p className="mt-2 font-semibold">{LAUNCH}</p>
            <p className="mt-2 text-muted">17 chapters · about 350 pages</p>
            <div className="mt-6 flex flex-wrap justify-center gap-3">
              <ButtonLink href={BUY_URL} external size="lg" className={INDIA}>
                Buy now
              </ButtonLink>
              <ButtonLink href={PAYPAL_URL} external size="lg" className={ABROAD}>
                Buy with PayPal
              </ButtonLink>
            </div>
          </Card>
        </Container>
      </Section>
    </>
  );
}
