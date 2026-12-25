import type { Workshop } from "./types";

/**
 * Live workshops.
 *
 * DATES ARE ISO WITH AN OFFSET and are always rendered through
 * Intl.DateTimeFormat — never a hardcoded "12 Oct 2026" string, which would
 * be wrong for half the audience and unreadable for the rest.
 *
 * The first entry is the real programme brief. Everything with
 * `placeholder: true` is illustrative structure so the page, filters and
 * countdown have something to work against; the UI labels them.
 */
const antenna101: Workshop = {
  slug: "advanced-antenna-design-em-simulation",
  title: "Advanced Antenna Design & EM Simulation",
  /** The line the carousel leads with. */
  subtitle: "with Ansys HFSS + SBR+",
  summary:
    "Five evenings, live and hands-on, taking a research paper through to a high-fidelity EM model — unit cells, phased arrays, FE-BI hybrid analysis and SBR+.",
  description:
    "A five-evening intensive for engineers who already model antennas and now need the methods larger problems demand. It covers periodic and Master/Slave boundaries with Floquet ports for unit cells and metasurfaces, phased arrays with mutual coupling and active S-parameters, FE-BI and hybrid FEM–BI for antenna–platform interaction, and SBR+ for electrically large structures and RCS. The through-line is solver choice: not only how to drive HFSS, but which EM method fits which problem. It closes with a mini-project that carries a published paper all the way to an interpreted result.",
  /* Five 2-hour evening sessions on consecutive days, 7–9 pm IST. */
  startsAt: "2026-11-21T19:00:00+05:30",
  endsAt: "2026-11-25T21:00:00+05:30",
  /* Seats keep selling after this — only the price changes. */
  earlyBirdUntil: "2026-11-20T23:59:00+05:30",
  durationLabel: "5 sessions × 2 hrs · 7–9 pm IST",
  mode: "Live Online",
  level: "Advanced",
  domains: ["Antenna", "RF", "Simulation"],
  /** The capability chips from the cover slide. */
  topics: [
    "Phased Arrays",
    "Unit Cells",
    "FE-BI",
    "Hybrid Analysis",
    "SBR+",
    "Beam Steering",
    "Metasurfaces",
    "Advanced HFSS",
  ],
  days: [
    {
      day: 1,
      title: "Advanced HFSS & Unit-Cell Techniques",
      points: [
        "Periodic & Master/Slave boundaries",
        "Floquet ports & infinite arrays",
        "Reflection / transmission phase",
        "Metasurface & FSS unit cells",
      ],
    },
    {
      day: 2,
      title: "Phased Arrays & Beam Steering",
      points: [
        "Array factor: linear & planar",
        "Beam steering & grating lobes",
        "Mutual coupling & active S-params",
        "Finite-array simulation",
      ],
    },
    {
      day: 3,
      title: "FE-BI & Hybrid Analysis",
      points: [
        "FE-BI & hybrid FEM–BI concepts",
        "Full-wave vs hybrid: when to use",
        "Antenna–platform interaction",
        "Hybrid workflow in HFSS",
      ],
    },
    {
      day: 4,
      title: "SBR+ & High-Frequency EM",
      points: [
        "Shooting & bouncing rays",
        "RCS & electrically large platforms",
        "Antenna placement on platforms",
        "SBR+ vs FEM: picking a solver",
      ],
    },
    {
      day: 5,
      title: "Advanced Architectures + Research Workflow",
      points: [
        "Conformal & metasurface antennas",
        "CDDAM / FDDAM concepts",
        "Optimetrics & Design Explorer",
        "PyAEDT & MATLAB automation",
      ],
    },
  ],
  projectFlow: [
    "Paper",
    "Geometry",
    "HFSS Model",
    "Simulate",
    "Optimise",
    "Interpret",
  ],
  pitch: {
    title: "Not just how to use HFSS.",
    body: "Learn which EM method fits which problem: FEM, FE-BI, hybrid or SBR+.",
  },
  includes: [
    "5 live sessions (10 hours)",
    "Recorded session access",
    "HFSS + SBR+ project files",
    "Unit-cell & phased-array templates",
    "FE-BI / hybrid-analysis examples",
    "MATLAB / Python source codes",
    "Research-paper reading list",
    "Assignments + final mini-project",
    "Certificate of Completion",
    "Post-workshop Q&A + updates",
  ],
  /* The carousel itemises the Premium batch only. Saying so keeps the
     cheapest seat from appearing to buy all ten lines. */
  includesNote:
    "As itemised for the Premium (Professional / Research) batch. Every plan includes the five live sessions — check the rest against your plan before paying.",
  audience: [
    "RF & Microwave Engineers",
    "Antenna Design Engineers",
    "EM Simulation Engineers",
    "RF System Engineers",
    "Radar Engineers",
    "Defence & Aerospace",
    "Wireless / 5G / 6G",
    "PCB & High-Speed Hardware",
    "R&D Engineers & Scientists",
    "M.Tech / PhD Researchers",
    "Final-year B.Tech / M.Tech",
  ],
  tiers: [
    {
      id: "student",
      label: "Student / Researcher",
      forWho: "Students and researchers. Early-bird seats are limited.",
      priceInr: 2499,
      standardPriceInr: 2999,
      href: "https://rzp.io/rzp/XlSQZcl",
      /* PayPal early-bird link (US$34.99) until 23 Dec; the US$39.99 regular link replaces it after. */
      paypalHref: "https://www.paypal.com/ncp/payment/HKXB5KNZTM9ZN",
      paypalUsd: 34.99,
      note: "Early bird",
    },
    {
      id: "professional",
      label: "Working Professional",
      forWho: "Working engineers on the standard plan.",
      priceInr: 3999,
      href: "https://rzp.io/rzp/F92ASzv",
      paypalHref: "https://www.paypal.com/ncp/payment/2WNJ2FZU6DZQJ",
      paypalUsd: 54.99,
    },
    {
      id: "premium",
      label: "Premium",
      forWho:
        "Professional and research batch — every resource above, with the Certificate of Completion included, plus post-workshop Q&A and updates.",
      priceInr: 4999,
      href: "https://rzp.io/rzp/ZgRxDLXe",
      paypalHref: "https://www.paypal.com/ncp/payment/N9N8GAFEXMLZ6",
      paypalUsd: 64.99,
      note: "Best value",
      highlight: true,
    },
    {
      /* No payment link of its own: it is arranged on top of a seat, and
         Premium already carries it. */
      id: "certificate",
      label: "Certificate",
      forWho:
        "Add-on to a Student or Professional seat: a Certificate of Completion carrying a unique ID. Already included with Premium.",
      priceInr: 500,
      href: null,
      /* PayPal for buyers outside India; Razorpay buyers arrange it on top of a seat. */
      paypalHref: "https://www.paypal.com/ncp/payment/NW4Z93KW6YM5E",
      paypalUsd: 6.99,
      addOn: true,
    },
  ],
  /** The headline figure on cards is the lowest seat price. */
  priceInr: 2499,
  status: "Open",
  image: "/images/workshop-antenna-101.webp",
  imageOrientation: "landscape",
  instructorId: "lead",
  /*
   * The case for the seat. Kept to things that are checkable — what you
   * leave with, how the batch is run, what a wrong design spin costs —
   * rather than urgency language the audience would see straight through.
   */
  valueProps: [
    {
      title: "A small batch, deliberately",
      body: "Seats are limited so questions get answered live, in the session, rather than in a queue afterwards.",
    },
    {
      title: "You keep the files",
      body: "HFSS and SBR+ projects, unit-cell and phased-array templates and the MATLAB/Python scripts stay with you — the workshop ends, the toolkit does not.",
    },
    {
      title: "Cheaper than one wrong spin",
      body: "A board respun because a converged result was mistaken for a correct one costs more than a seat. Five evenings against that is the trade.",
    },
    {
      title: "Methods, not menu clicks",
      body: "Tool tutorials age with the interface. Knowing when FEM, FE-BI, hybrid or SBR+ is the right solver does not.",
    },
  ],
  disclaimer:
    "Antenna 101 by Electronics 101 is an independent educational initiative, not affiliated with any institution, company, government body, PSU or defence organisation. Ansys, HFSS and SBR+ are trademarks of their respective owners.",
};

/**
 * Slot 2 — the same programme run again over the Christmas week. Only the
 * dates, the early-bird deadline and the page address differ, so everything
 * else is taken from Slot 1 rather than copied. The payment links are shared
 * with Slot 1 too: Razorpay cannot tell the two batches apart, so the batch
 * has to be confirmed with each buyer.
 */
const antenna101Slot2: Workshop = {
  ...antenna101,
  slug: "advanced-antenna-design-em-simulation-slot-2",
  /* The Razorpay pages were expired and are active again (user, 2026-12-22). Some of their text still
     names the November dates. Remove this note when the user has updated the dates there. */
  paymentNote: {
    india: "Your seat is for 24–28 December 2026. If the payment page asks for a slot, choose \"SLOT 2 : 24-28 DEC\".",
    abroad: "Your seat is for 24–28 December 2026.",
  },
  title: "Advanced Antenna Design & EM Simulation — Slot 2",
  summary:
    "The Christmas-week batch: five evenings, live and hands-on, taking a research paper through to a high-fidelity EM model — unit cells, phased arrays, FE-BI hybrid analysis and SBR+.",
  /* Five 2-hour evening sessions on consecutive days, 7–9 pm IST. */
  startsAt: "2026-12-24T19:00:00+05:30",
  endsAt: "2026-12-28T21:00:00+05:30",
  /* Registration closes at the end of 23 Dec (user, 2026-12-22), so the higher student price never applies. */
  earlyBirdUntil: undefined,
  applyBy: "2026-12-23T23:59:00+05:30",
  closedFrom: "2026-12-24",
};

/* Slot 1 (21–25 Nov 2026) is no longer listed (user, 2026-11-22). Its object
 * stays above because Slot 2 is built from it. */
/*
 * Announced before registration opens (user, 2026-11-22). The tiers have no
 * payment links yet, so the page offers an enquiry instead of Register.
 * Timings fixed 2026-12-04 (user): 7–9 pm IST both evenings.
 * HFSS is an instructor demo; the hands-on parts use free tools.
 */
const airfDec: Workshop = {
  slug: "ai-powered-rf-microwave-engineering",
  title: "AI-Powered RF & Microwave Engineering",
  subtitle: "Antenna design, EM simulation and automation",
  summary:
    "Two days, live and online: HFSS with PyAEDT scripting, openEMS, scikit-rf, Qucs-S and KiCad, with AI used to write and debug the engineering scripts.",
  description:
    "A two-day masterclass on the modern RF workflow. You design a 2.4 GHz patch antenna, watch it built and swept in Ansys HFSS and driven from Python through PyAEDT, then simulate it yourself in openEMS. Day two moves to circuits and boards: S-parameters and Smith charts, matching networks and a filter in Qucs-S and ngspice, network analysis in scikit-rf, and an RF board in KiCad with a 50 Ω line and an SMA launch. Throughout, AI assistants are used the way an engineer would use them: to draft scripts, check calculations and find bugs, with every result checked against the physics.",
  /* Two 2-hour evening sessions, 7–9 pm IST on consecutive days. */
  startsAt: "2026-12-12T19:00:00+05:30",
  endsAt: "2026-12-13T21:00:00+05:30",
  earlyBirdUntil: "2026-12-05T23:59:00+05:30",
  durationLabel: "2 days · 7–9 pm IST each evening",
  mode: "Live Online",
  level: "Advanced",
  domains: ["RF", "Antenna", "Simulation", "PCB", "AI"],
  days: [
    {
      day: 1,
      title: "Antennas, HFSS automation and open-source EM",
      points: [
        "Antenna fundamentals and design calculations",
        "AI-assisted antenna design and optimisation",
        "2.4 GHz microstrip patch: model, setup, S11 and pattern",
        "HFSS driven from Python with PyAEDT: parametric sweeps (instructor demo)",
        "openEMS FDTD: geometry, mesh, boundaries and results (hands-on)",
      ],
    },
    {
      day: 2,
      title: "RF circuits, PCB and automation",
      points: [
        "S-parameters and Smith charts",
        "Impedance matching and an RF filter in Qucs-S and ngspice",
        "Network analysis with scikit-rf",
        "RF schematic and PCB in KiCad: 50 Ω lines and SMA launches",
        "Python analysis scripts, written and debugged with AI help",
      ],
    },
  ],
  topics: [
    "Ansys HFSS",
    "PyAEDT",
    "openEMS",
    "scikit-rf",
    "Qucs-S",
    "ngspice",
    "KiCad",
    "Python",
    "AI-assisted scripting",
  ],
  projectFlow: [
    "2.4 GHz patch antenna",
    "HFSS + PyAEDT automation",
    "Filter and matching network",
    "RF PCB and transmission line",
  ],
  includes: [
    "Two days of live sessions with Q&A",
    "Digital certificate of participation",
    "Project files, Python scripts and simulation examples",
    "A prompt library for engineering scripts",
    "Reference notes",
  ],
  audience: [
    "B.Tech / M.Tech students",
    "PhD scholars and researchers",
    "Antenna and RF engineers",
    "Microwave and electronics engineers",
    "PCB design engineers",
    "Faculty members",
  ],
  tiers: [
    {
      id: "student",
      label: "Student / Researcher",
      forWho: "Students, PhD scholars and researchers.",
      priceInr: 1499,
      standardPriceInr: 1999,
      /* USD = the PayPal prices, fees and conversion included (user, 2026-12-04; were 19 / 25). */
      priceUsd: 21.99,
      standardPriceUsd: 27.99,
      /* Razorpay page for the 12–13 Dec batch (user, 2026-11-23). */
      href: "https://rzp.io/rzp/x0l8F4vr",
      /* PayPal early-bird link until 5 Dec; the US$27.99 link replaces it after. */
      paypalHref: "https://www.paypal.com/ncp/payment/CBF2RBJADWU4U",
      paypalUsd: 21.99,
      note: "Early bird",
    },
    {
      id: "professional",
      label: "Working Professional",
      forWho: "Working engineers, faculty and company-sponsored participants.",
      priceInr: 2999,
      standardPriceInr: 3999,
      /* USD = the PayPal prices, fees and conversion included (user, 2026-12-04; were 39 / 49). */
      priceUsd: 41.99,
      standardPriceUsd: 54.99,
      /* Razorpay page for the 12–13 Dec batch (user, 2026-11-23). */
      href: "https://rzp.io/rzp/kkBadvV",
      /* PayPal early-bird link until 5 Dec; the US$54.99 link replaces it after. */
      paypalHref: "https://www.paypal.com/ncp/payment/J35CNGXXEQVJA",
      paypalUsd: 41.99,
      note: "Early bird",
    },
  ],
  /** The headline figure on cards is the lowest seat price. */
  priceInr: 1499,
  status: "Open",
  /* 20 seats in all (user, 2026-11-23). Lower seatsLeft by hand as seats sell. */
  seats: 20,
  seatsLeft: 20,
  instructorId: "lead",
  /* The PR10 poster from shorts/out/PR10-AiRf.jpg. */
  image: "/images/workshop-ai-rf.webp",
  imageOrientation: "portrait",
  disclaimer:
    "Ansys and HFSS are trademarks of ANSYS, Inc. HFSS is shown by the instructor; participants need no Ansys licence for the hands-on parts. Electronics 101 is an independent educational initiative.",
};

/*
 * The January batch (user, 2026-11-22): same programme, tiers and prices, run on the first
 * weekend of 2027. Early bird ends 7 days before it starts. Timings not fixed yet.
 */
const airfJan: Workshop = {
  ...airfDec,
  slug: "ai-powered-rf-microwave-engineering-january",
  title: "AI-Powered RF & Microwave Engineering — January batch",
  subtitle: "Start the new year with new skills",
  summary:
    "Start the new year with new skills: two days, live and online, with HFSS and PyAEDT, openEMS, scikit-rf, Qucs-S and KiCad, and AI to write and debug the engineering scripts.",
  startsAt: "2027-01-02T10:00:00+05:30",
  /* January timings not fixed yet (only December's were, 2026-12-04). */
  timeTba: true,
  durationLabel: "2 days · timings to be announced",
  endsAt: "2027-01-03T17:00:00+05:30",
  earlyBirdUntil: "2026-12-26T23:59:00+05:30",
  /* Same payment links as December (user, 2026-12-22): the Razorpay pages have a slot list with
     2–3 Jan. The PayPal pages still name the December dates, so the note explains it. */
  paymentNote: {
    india: "On the Razorpay page, choose \"Slot 2 (2-3 JAN 2027)\" as your time slot.",
    abroad: "The PayPal page shows the December dates. If you pay from this page, your seat is for 2–3 January 2027.",
  },
  status: "Open",
  /* 25 seats per batch (user, 2026-12-24). Lower seatsLeft by hand as seats sell. */
  seats: 25,
  seatsLeft: 25,
  /* Frame 0 of the PR12 January poster. */
  image: "/images/workshop-ai-rf-january.webp",
};

export const workshops: Workshop[] = [
  antenna101Slot2,
  {
    slug: "rf-microwave-antenna-design",
    title: "RF & Microwave Antenna Design",
    /** The line the poster leads with. */
    subtitle: "From Fundamentals to HFSS Simulation",
    summary:
      "Two days, live and online, from 50 Ω fundamentals to a microstrip patch you have modelled, simulated and verified yourself.",
    description:
      "A working engineer's introduction to antenna design. Day one builds the RF groundwork — frequency and wavelength, impedance and VSWR, 50 Ω transmission lines and what S-parameters actually mean in practice. Day two is hands-on HFSS: geometry, boundaries, mesh and excitation, then reading S11, VSWR, gain and the radiation pattern off your own model. Throughout, the emphasis is the practical workflow from specification to final result — and the simulation mistakes that quietly produce confident wrong answers.",
    /* Two evening sessions, 7–9 pm IST on consecutive days. */
    startsAt: "2026-12-05T19:00:00+05:30",
    endsAt: "2026-12-06T21:00:00+05:30",
    applyBy: "2026-12-04T23:59:00+05:30",
    durationLabel: "2 days · 7–9 pm IST each evening",
    liveOnly: true,
    mode: "Live Online",
    level: "Intermediate",
    domains: ["RF", "Antenna", "Simulation"],
    /** Straight off the workshop poster — eight modules, each with its scope. */
    modules: [
      { title: "RF & Microwave Fundamentals", detail: "Frequency, wavelength, impedance, VSWR" },
      { title: "50 Ω Transmission Lines", detail: "S-parameters and their practical meaning" },
      { title: "Antenna Parameters", detail: "Gain, directivity, efficiency, bandwidth" },
      { title: "Microstrip Patch Antenna Design", detail: "Design concepts, dimensions, feed" },
      { title: "HFSS Modelling Workflow", detail: "Geometry, boundary, mesh, excitation" },
      { title: "Simulation & Analysis", detail: "S11, VSWR, radiation pattern, gain" },
      { title: "Practical Design Workflow", detail: "From specification to final results" },
      { title: "Common Simulation Mistakes", detail: "And how to avoid them" },
    ],
    topics: [
      "RF & Microwave Fundamentals",
      "50 Ω Transmission Lines",
      "Antenna Parameters",
      "Microstrip Patch Antenna Design",
      "HFSS Modelling Workflow",
      "Simulation & Analysis",
      "Practical Design Workflow",
      "Common Simulation Mistakes",
    ],
    includes: [
      "Two live evening sessions, 7–9 pm IST, with a Q&A throughout",
      "Study material as PDF",
      "Certificate of participation",
      "A worked antenna design example and an HFSS demo",
      "The material and model files are shared with you afterwards",
    ],
    tiers: [
      {
        id: "student",
        label: "Student",
        forWho: "Currently enrolled students — carry your institute ID to the session.",
        priceInr: 299,
        standardPriceInr: 499,
        href: "https://rzp.io/rzp/M61v0Gt",
        paypalHref: "https://www.paypal.com/ncp/payment/K5NE3E6PWMSWS",
        paypalUsd: 6.99,
        note: "Early bird",
      },
      {
        id: "industry",
        label: "Industry / Professional",
        forWho: "Working engineers and company-sponsored participants.",
        priceInr: 699,
        standardPriceInr: 1199,
        href: "https://rzp.io/rzp/TFMTYhq7",
        paypalHref: "https://www.paypal.com/ncp/payment/545GFUGZTW73Y",
        paypalUsd: 16.99,
        note: "Early bird",
      },
    ],
    seats: 40,
    seatsLeft: 40,
    /** The headline figure on cards is the lowest seat price. */
    priceInr: 299,
    status: "Open",
    instructorId: "lead",
    image: "/images/workshop-rf-antenna.jpg",
  },
  airfDec,
  airfJan,
];

export const getWorkshop = (slug: string) => workshops.find((w) => w.slug === slug);

/** The lowest US$ seat price that can be paid, or null. The ₹ headline is `priceInr`. */
export const lowestUsd = (w: Workshop) => {
  const usd = (w.tiers ?? []).flatMap((t) => (!t.addOn && t.paypalHref && t.paypalUsd ? [t.paypalUsd] : []));
  return usd.length ? Math.min(...usd) : null;
};

/** Soonest first, past events dropped. */
export const upcomingWorkshops = (now = new Date()) =>
  workshops
    .filter((w) => new Date(w.startsAt).getTime() > now.getTime())
    .sort((a, b) => new Date(a.startsAt).getTime() - new Date(b.startsAt).getTime());
