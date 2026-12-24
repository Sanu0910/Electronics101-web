import type { Metadata } from "next";
import Image from "next/image";
import type { ReactNode } from "react";
import { asset } from "@/lib/paths";
import { Badge, ButtonLink, Card, Container, Section, SectionHead } from "@/components/ui/primitives";
import { ABROAD, INDIA, Regional } from "@/components/ui/Regional";
import { RegionSwitch } from "@/components/ui/RegionSwitch";

/*
 * Electronics 101 – Signals & Systems, complete book (user, 2026-12-12: "₹249 launch offer, then ₹499").
 *   launch offer ₹249 on the Razorpay Payment Page below until OFFER_UNTIL; regular price ₹499 after that
 *   -- after OFFER_UNTIL: put the ₹499 Razorpay page in BUY_URL and update the copy
 *   international: PayPal US$12.99 (same link as shorts/src/promo/BookCampaign.tsx)
 *   (2026-11-25 to 10 Dec it was a pre-order: ready chapters 29 Nov, complete book 10 Dec)
 * Every copy is a personalised PDF (name, email, order number on every page).
 */
const BUY_URL = "https://rzp.io/rzp/bwbE8S2S";
const PAYPAL_URL = "https://www.paypal.com/ncp/payment/N56YP3EMJXR26";
const OFFER_UNTIL = "31 Dec";

export const metadata: Metadata = {
  title: "Signals & Systems book for GATE EC / EE / IN",
  description:
    "Electronics 101 – Signals & Systems: the complete book, 20 chapters, about 600 pages of plain-language notes with step-by-step derivations and solved GATE problems. Free chapter 1.",
  alternates: { canonical: "/book" },
  openGraph: {
    title: "Electronics 101 – Signals & Systems · out now",
    description: "The complete book for GATE EC / EE / IN and ESE: 20 chapters, about 600 pages. Free chapter 1.",
    images: [{ url: "/images/book/cover.jpg", width: 720, height: 1019, alt: "Signals and Systems book cover" }],
  },
};

const CHAPTERS = [
  "Basics of Signals",
  "Standard Continuous Time Signals",
  "Discrete Time Signals",
  "Even and Odd Signals",
  "Periodic and Non-Periodic Signals",
  "Orthogonal and Non-Orthogonal Signals",
  "Energy, Power and NENP Signals",
  "Causal, Bounded and Integrable Signals",
  "Systems",
  "Convolution and CT LTI Systems",
  "Convolution and DT LTI Systems",
  "Properties of LTI Systems",
  "Continuous Time Fourier Series",
  "Continuous Time Fourier Transform",
  "Laplace Transforms",
  "Z-Transform",
  "Discrete Time Fourier Transform",
  "Discrete Fourier Transform",
  "Discrete Time Fourier Series",
  "Fast Fourier Transform (FFT)",
];
const HALF = Math.ceil(CHAPTERS.length / 2);

const STEPS: { when: string; what: ReactNode }[] = [
  { when: "Complete", what: "All 20 chapters, about 600 pages, from the basics to the FFT." },
  {
    when: "Price",
    what: <Regional india={`Launch offer ₹249 until ${OFFER_UNTIL}. Regular price ₹499 after that.`} abroad="US$12.99 through PayPal." />,
  },
  { when: "Your copy", what: "A PDF emailed to you, with your name on every page." },
  { when: "Free sample", what: "Read chapter 1 free before you buy." },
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
    a: "GATE EC, EE and IN aspirants, ESE candidates, and anyone preparing Signals & Systems for ECE interviews or university exams.",
  },
  {
    q: "Can I read some of it first?",
    a: "Yes. Chapter 1 is free below: the same style, layout and level as the rest of the book.",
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

export default function BookPage() {
  return (
    <>
      <Section>
        <Container wide>
          <div className="grid items-center gap-12 lg:grid-cols-[1fr_minmax(0,26rem)]">
            <div className="max-w-2xl">
              <div className="flex flex-wrap gap-2">
                <Badge tone="accent">Out now · complete book</Badge>
                <span className={INDIA}>
                  <Badge tone="warn">Launch offer until {OFFER_UNTIL}</Badge>
                </span>
              </div>
              <h1 className="mt-6 text-4xl font-bold leading-[1.05] tracking-tight sm:text-5xl">
                Electronics 101 – <span className="text-accent">Signals &amp; Systems</span>
              </h1>
              <p className="mt-4 text-lg text-muted">For GATE EC / EE / IN and ESE</p>
              <p className="mt-6 max-w-xl text-lg">
                I used to get my lowest marks in Signals &amp; Systems. Not because I didn&apos;t study, but because the
                standard books explained it in the most complicated way possible. So I wrote my own notes: every definition
                in plain words, every derivation step by step, every topic tied to the kind of question GATE actually asks.
                Those notes got me through the exam and through interview after interview. This book is those notes.
              </p>

              <div className="mt-8 flex flex-wrap items-end gap-x-6 gap-y-3">
                <div className={INDIA}>
                  <p className="text-sm text-muted">Launch offer</p>
                  <p className="text-5xl font-bold tracking-tight text-accent">₹249</p>
                </div>
                <p className={`${ABROAD} text-5xl font-bold tracking-tight text-accent`}>US$12.99</p>
                <p className={`${INDIA} pb-2 text-muted`}>
                  <span className="line-through">₹499</span> regular price after {OFFER_UNTIL}
                </p>
              </div>
              <div className="mt-6 flex flex-wrap gap-3">
                <ButtonLink href={BUY_URL} external size="lg" className={INDIA}>
                  Buy for ₹249
                </ButtonLink>
                <ButtonLink href={PAYPAL_URL} external size="lg" className={ABROAD}>
                  Buy with PayPal for US$12.99
                </ButtonLink>
                <ButtonLink href={asset("/downloads/signals-and-systems-chapter-1-free.pdf")!} external variant="secondary" size="lg">
                  Read chapter 1 free (PDF)
                </ButtonLink>
              </div>
              <p className="mt-4 text-sm text-muted">
                Digital PDF with your personal watermark ·{" "}
                <Regional india="UPI, cards and net banking through Razorpay" abroad="International cards and PayPal" />
              </p>
              <RegionSwitch className="mt-2" />
            </div>

            <Image
              src={asset("/images/book/cover.jpg")!}
              alt="Cover: Signals and Systems for GATE EC / EE / IN and ESE, Electronics 101"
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
          <Card className="grid items-center gap-6 p-6 sm:grid-cols-[7rem_1fr_auto] sm:p-8">
            <Image
              src={asset("/images/book/power-cover.jpg")!}
              alt="Cover: Power Electronics for GATE EE and ESE, Electronics 101"
              width={720}
              height={1019}
              className="w-28 rounded-lg border border-line"
            />
            <div>
              <Badge tone="accent">New book</Badge>
              <h2 className="mt-3 text-2xl font-bold">Electronics 101 – Power Electronics</h2>
              <p className="mt-2 text-muted">
                For GATE EE and ESE. 17 chapters, about 350 pages. Read chapters 1 and 2 free. <Regional india="₹229" abroad="US$7.99" />
              </p>
            </div>
            <ButtonLink href="/book/power-electronics" variant="secondary">
              See the book
            </ButtonLink>
          </Card>
        </Container>
      </Section>

      <Section>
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
            title="20 chapters, from the basics to the FFT"
            lead="Definitions, step-by-step derivations, worked examples and solved GATE-style questions in every chapter."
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
          <SectionHead eyebrow="Look inside" title="Pages from chapter 1" lead="The free chapter is the real thing, not a teaser." />
          <div className="mt-10 grid gap-6 sm:grid-cols-2">
            {[
              ["chapter1-p1", "Chapter 1 opening page: course outline and the definitions of a signal and a function"],
              ["chapter1-p4", "A chapter 1 page with worked sampling examples"],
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
            <ButtonLink href={asset("/downloads/signals-and-systems-chapter-1-free.pdf")!} external variant="secondary">
              Download the free chapter (PDF, 18 pages)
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
              <Regional india="₹249 launch offer" abroad="US$12.99" /> · complete book
            </p>
            <p className="mt-2 text-muted">20 chapters · about 600 pages<span className={INDIA}> · ₹499 after {OFFER_UNTIL}</span></p>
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
