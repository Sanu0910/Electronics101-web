import type { Metadata } from "next";
import { LegalPage, Clause } from "@/app/legal/LegalPage";
import { site } from "@/config/site";
import { CAREERS_EMAIL } from "@/content/careers";

export const metadata: Metadata = {
  title: "RF Career Connect Privacy Notice",
  description: "What RF Career Connect collects when you register, why, who sees it and how to delete it.",
  alternates: { canonical: "/rf-career-connect/privacy" },
};

/** If the meaning changes, also change CONSENT_VERSION in the careers worker (src/options.js). */
export default function CareersPrivacyPage() {
  const mail = (
    <a href={`mailto:${CAREERS_EMAIL}`} className="text-accent underline">
      {CAREERS_EMAIL}
    </a>
  );
  return (
    <LegalPage
      title="RF Career Connect Privacy Notice"
      updated="22 December 2026"
      intro="What we collect when you register, why, and how you can delete it."
    >
      <Clause heading="What we collect">
        <p>
          Your name, email address, state, qualification, current status, graduation year and the RF tracks you choose. If
          you answer it, also what you need the most help with.
        </p>
        <p>We also record which consent boxes you ticked, the version of this notice, and the time.</p>
        <p>We do not ask for your phone number, CV, home address, date of birth, Aadhaar, PAN or bank details.</p>
      </Clause>
      <Clause heading="Why we collect it">
        <p>
          To confirm your registration, to plan career webinars that match what people need, and to count how many people
          the programme helps. If you ticked the optional box, also to email you about free career webinars and new
          vacancies.
        </p>
      </Clause>
      <Clause heading="Who sees it">
        <p>
          Only the {site.name} team that runs RF Career Connect. We do not sell your information. We do not share it with
          employers, sponsors or recruiters.
        </p>
        <p>
          Two companies process it for us. Cloudflare runs the form and stores the registrations. Brevo (Sendinblue SAS,
          France) sends the emails. They may process the information outside India.
        </p>
      </Clause>
      <Clause heading="How long we keep it">
        <p>
          We delete your registration automatically 12 months after you last sent the form. You can delete it sooner. We
          may keep numbers that do not identify anyone, such as the total number of registrations.
        </p>
      </Clause>
      <Clause heading="Your choices">
        <p>
          <strong className="text-fg">Delete:</strong> use the delete link in your confirmation email. It removes your
          registration and your consent record at once.
        </p>
        <p>
          <strong className="text-fg">Correct, or stop the updates:</strong> send the form again with the same email
          address. The new answers replace the old ones. If you do not tick the updates box, we stop the updates.
        </p>
        <p>
          <strong className="text-fg">See what we hold, or complain:</strong> email {mail}.
        </p>
      </Clause>
      <Clause heading="Protection against misuse">
        <p>
          To limit automated sign-ups, we keep one-way codes made from your IP address and your email address for about two
          days. They cannot be read as an address.
        </p>
        <p>
          When you open a vacancy from our page, we count the click. We do not record who clicked. This page sets no
          cookies.
        </p>
      </Clause>
      <Clause heading="Age">
        <p>You must be 18 or older to register.</p>
      </Clause>
    </LegalPage>
  );
}
