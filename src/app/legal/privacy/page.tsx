import type { Metadata } from "next";
import { LegalPage, Clause } from "../LegalPage";
import { site } from "@/config/site";

export const metadata: Metadata = {
  title: "Privacy Policy",
  description:
    "What personal data Electronics 101 collects, why, and what happens to it.",
  alternates: { canonical: "/legal/privacy" },
};

export default function PrivacyPage() {
  return (
    <LegalPage
      title="Privacy Policy"
      updated="22 December 2026"
      intro="What is collected, why, and what happens to it."
    >
      <Clause heading="What is collected">
        <p>
          When you submit an enquiry or feedback form: your name, email address,
          optionally a WhatsApp number, and whatever you write in the message.
        </p>
        <p>
          Contact form messages are stored with Cloudflare so that we can answer them, and
          are deleted automatically after 12 months. Brevo delivers each message to our
          inbox and sends you one automatic reply. We also keep a one-way code made from
          your IP address and one made from your email address for up to three days, to
          stop automated messages. Copies in our email inbox are not deleted automatically.
          You can ask us to delete them.
        </p>
        <p>
          When you tell us which planned workshops you want: your name, email address, the
          topics, whether you are a student or a professional, and the time that suits you. We
          store this with Cloudflare, use it to plan workshops and to email you when a
          workshop that you selected opens, and delete it automatically after 12 months.
        </p>
        <p>
          When you register for a paid programme, payment is handled entirely on the
          payment provider&rsquo;s own page. Card and banking details never reach this
          website and are never stored by {site.name}.
        </p>
      </Clause>

      <Clause heading="Workshop recordings">
        <p>
          When you sign in to the workshop recordings, we record your sign-in times,
          your browser type, how much of each video you have watched, the files you
          download, and a device ID. The device ID is worked out from your
          browser&rsquo;s settings, such as screen size, fonts and time zone. It is not a
          cookie.
        </p>
        <p>
          The device ID is used only to see whether a personal login is being shared. It
          does not block anyone automatically, it is not used for advertising, and it is
          not used on the rest of this website.
        </p>
      </Clause>

      <Clause heading="Email updates (Insider Network)">
        <p>
          When you join the Insider Network, we keep your email address, your first name
          if you give it, the topics you pick, the page where you signed up, the time you
          signed up and confirmed, and the version of the consent text you agreed to. We
          also keep a one-way code made from your IP address. We use it only to stop
          automated sign-ups. It cannot be turned back into the address.
        </p>
        <p>
          You join only after you click the link in our confirmation email. We send you
          emails only about the topics you picked. Every email has an unsubscribe link,
          and it works at once.
        </p>
        <p>
          The list is kept with Brevo (Sendinblue SAS, France), which sends the emails.
          The sign-up form runs on Cloudflare. If you unsubscribe, we keep your address
          only on a do-not-email list, so that we never email you again by mistake.
        </p>
      </Clause>

      <Clause heading="Why it is collected">
        <p>
          To reply to you, to deliver a programme you have registered for, and to send
          material relating to it. Not to build a marketing profile.
        </p>
      </Clause>

      <Clause heading="Feedback and publication">
        <p>
          Feedback is published only if you tick the permission box, and only after
          review. You can ask for it to be removed at any time.
        </p>
      </Clause>

      <Clause heading="Sharing">
        <p>
          Personal data is not sold. It is shared only with the service providers
          needed to run a programme — for example the payment provider and the
          platform a live session runs on — and, for email updates, the contact
          form and RF Career Connect, Brevo and Cloudflare.
        </p>
      </Clause>

      <Clause heading="Your choices">
        <p>
          You can ask what is held about you, ask for it to be corrected, or ask for it
          to be deleted. Use the contact form and the request will be actioned.
        </p>
      </Clause>

      <Clause heading="Analytics and cookies">
        <p>
          This site currently sets no advertising or tracking cookies. If analytics are
          added later, this policy will be updated before they go live rather than
          afterwards.
        </p>
      </Clause>
    </LegalPage>
  );
}
