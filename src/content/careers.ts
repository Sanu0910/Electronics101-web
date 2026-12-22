/**
 * RF Career Connect: tracks, form options and the vacancy list.
 *
 * VACANCY RULES. A vacancy goes in only after someone opened the employer's own
 * notice and read it. Every detail below comes from that notice. If a detail is
 * not in the notice, leave it out. Check each one again at least every 14 days
 * and update `checkedOn`. A vacancy hides itself after its deadline.
 */

/** NEXT_PUBLIC_CAREERS_API is set only for a local test against `wrangler dev`. */
export const CAREERS_API =
  process.env.NEXT_PUBLIC_CAREERS_API ?? "https://e101-careers.sanuroybhs.workers.dev";

/** Questions and privacy requests. This mailbox is known to receive email. */
export const CAREERS_EMAIL = "sales@electronics101.online";

/* These three lists must match the worker (infrastructure/new-services/careers/src/options.js). */

export const tracks = [
  { id: "antenna", title: "Antenna Engineering", detail: "Patch antennas, arrays, radiation patterns, HFSS or CST" },
  { id: "rf", title: "RF and Microwave Design", detail: "Filters, amplifiers, matching networks, S-parameters" },
  { id: "pcb", title: "RF Hardware and PCB", detail: "RF layout, impedance control, grounding, fabrication" },
  { id: "test", title: "RF Testing and Validation", detail: "VNA, spectrum analyser, calibration, test plans" },
  { id: "wireless", title: "Wireless and Satellite Systems", detail: "Link budgets, GNSS, satellite communication" },
  { id: "emc", title: "EMC, EMI, SI and PI", detail: "Emissions, immunity, signal and power integrity" },
  { id: "radar", title: "Radar and Defence Electronics", detail: "Radar basics, RF front ends, phased arrays" },
] as const;

export const qualifications = ["B.Tech", "B.E.", "M.Tech", "M.E.", "Other"];

export const states = [
  "Andaman and Nicobar Islands", "Andhra Pradesh", "Arunachal Pradesh", "Assam", "Bihar", "Chandigarh", "Chhattisgarh",
  "Dadra and Nagar Haveli and Daman and Diu", "Delhi", "Goa", "Gujarat", "Haryana", "Himachal Pradesh", "Jammu and Kashmir",
  "Jharkhand", "Karnataka", "Kerala", "Ladakh", "Lakshadweep", "Madhya Pradesh", "Maharashtra", "Manipur", "Meghalaya",
  "Mizoram", "Nagaland", "Odisha", "Puducherry", "Punjab", "Rajasthan", "Sikkim", "Tamil Nadu", "Telangana", "Tripura",
  "Uttar Pradesh", "Uttarakhand", "West Bengal", "Outside India",
];

export type Vacancy = {
  /** Lower-case letters, digits and hyphens. Also the name in the click count. */
  id: string;
  title: string;
  employer: string;
  location: string;
  type: string;
  /** Who can apply, in the words of the notice. */
  eligibility: string[];
  /** How to apply, when the link alone does not explain it. */
  apply?: string;
  pay?: string;
  /** ISO date of the last day to apply. Leave out when the notice gives none. */
  deadline?: string;
  /** The employer's own notice or application page, never a job portal. */
  href: string;
  checkedOn: string;
};

export const vacancies: Vacancy[] = [
  {
    id: "drdo-cabs-jrf-2027",
    title: "Junior Research Fellow, Electronics and Communication",
    employer: "Centre for Airborne Systems (CABS), DRDO",
    location: "Bengaluru",
    type: "Research fellowship, 2 years",
    eligibility: [
      "First-division B.E./B.Tech in ECE or an equivalent subject, with a valid 2025 or 2026 GATE score",
      "Or first-division M.E./M.Tech, with a first division at both levels",
      "Age limit 28 on 31 Dec 2026, with relaxation for SC/ST and OBC candidates",
    ],
    apply: "Email your willingness by 24 Jan 2027, then attend the ECE walk-in interview on 28 Jan 2027.",
    pay: "₹37,000 a month plus HRA",
    deadline: "2027-01-24",
    href: "https://www.drdo.gov.in/drdo/sites/default/files/vacancy/advtCABS_JRF27112026.pdf",
    checkedOn: "2026-12-22",
  },
  {
    id: "galaxeye-rf-intern",
    title: "RF and Microwave Engineering Intern",
    employer: "GalaxEye Space",
    location: "Bengaluru",
    type: "Internship",
    eligibility: [
      "Good basics in RF, transmission lines, S-parameters, matching and antennas",
      "Know RF test equipment, and Python or MATLAB",
      "CST, HFSS, ADS or AWR experience helps",
    ],
    apply: "The work covers antenna and array simulation, phased arrays and RF measurements for radar.",
    href: "https://careers.galaxeye.space/jobs/Careers/214465000005693406",
    checkedOn: "2026-12-22",
  },
  {
    id: "bel-milcom-sr-asst-engineer",
    title: "Senior Assistant Engineer, Military Communication",
    employer: "Bharat Electronics Limited (BEL)",
    location: "Several locations in India",
    type: "Fixed term, 5 years",
    eligibility: [
      "B.E./B.Tech in Electronics and Communication with at least 55% (pass class for SC, ST and PwBD)",
      "At least 1 year of relevant experience after the degree, on 1 Dec 2026",
      "Age limit 28 on 1 Dec 2026, with relaxation for reserved categories",
    ],
    apply: "Apply online on the BEL site. BEL charges a ₹472 application fee. SC, ST, PwBD and ex-servicemen candidates do not pay it.",
    pay: "About ₹10 lakh a year (CTC)",
    deadline: "2026-12-29",
    href: "https://bel-india.in/wp-content/uploads/2026/12/CS-FTE-Web-Advt-Final.pdf",
    checkedOn: "2026-12-22",
  },
  {
    id: "galaxeye-embedded-fresher",
    title: "Embedded Systems Engineer, Fresher",
    employer: "GalaxEye Space",
    location: "Bengaluru",
    type: "Full time",
    eligibility: [
      "Bachelor's degree in ECE, EEE, E&I, Mechatronics or a related field, with 0 to 1 year of experience",
      "Embedded or electronics project work during the degree",
      "Know microcontrollers and basic lab instruments",
    ],
    apply: "This is an embedded role, not an RF design role. The team builds radar satellites.",
    href: "https://careers.galaxeye.space/jobs/Careers/214465000004030784",
    checkedOn: "2026-12-22",
  },
  {
    id: "galaxeye-hardware-intern",
    title: "Embedded Hardware Intern",
    employer: "GalaxEye Space",
    location: "Bengaluru",
    type: "Internship",
    eligibility: [
      "Bachelor's or Master's in ECE, Electrical or a related field",
      "Working knowledge of schematic design, PCB layout and fabrication",
      "Knowledge of EMC and EMI in circuit design, and C or C++",
    ],
    href: "https://careers.galaxeye.space/jobs/Careers/214465000000360243",
    checkedOn: "2026-12-22",
  },
];

/** Set by the owner on 2026-12-22. `day` is the Indian date: the card changes after it. */
export const webinar = {
  day: "2027-01-10",
  startsAt: "2027-01-10T12:00:00+05:30",
  label: "Sunday, 10 January 2027, 12 noon IST",
};

export const faq = [
  {
    q: "Is it really free?",
    a: "Yes. Registration, the vacancy list and the career webinars are free. We never ask for money for a referral, a vacancy or an interview. Some government employers charge their own application fee. If they do, the vacancy says so.",
  },
  {
    q: "Will you get me a job?",
    a: "No one can promise that, and we do not. We help you prepare and we show you vacancies that we have checked. The employer decides who to select.",
  },
  {
    q: "Do I need to register to see the vacancies?",
    a: "No. The list on this page is open to everyone. Registration lets us plan webinars for what people need, and lets us email you if you agree to that.",
  },
  {
    q: "Do you share my details with employers?",
    a: "No. We do not send your details to any employer. You apply yourself, on the employer's own site.",
  },
  {
    q: "What does a checked vacancy mean?",
    a: "We opened the employer's own notice and read it on the date shown. It does not mean that the employer works with us or supports this programme. Read the notice again before you apply, because an employer can change it at any time.",
  },
  {
    q: "Do I have to buy a workshop?",
    a: "No. Electronics 101 also sells workshops, but they are optional. They do not change what you get here.",
  },
  {
    q: "How do I remove my registration?",
    a: "Use the delete link in your confirmation email. It removes your registration at once.",
  },
];
