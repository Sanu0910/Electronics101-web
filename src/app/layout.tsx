import type { Metadata, Viewport } from "next";
import { Sora, JetBrains_Mono } from "next/font/google";
import "./globals.css";
import { Navbar } from "@/components/layout/Navbar";
import { Footer } from "@/components/layout/Footer";
import { BookBanner } from "@/components/layout/BookBanner";
import { InsiderLoader } from "@/components/insider/InsiderLoader";
import { site, socials } from "@/config/site";
import { CAREERS_API } from "@/content/careers";
import { jsonLdScript } from "@/lib/utils";

/**
 * Sora for headings and UI — geometric and technical, and it sets numerals
 * cleanly, which matters on a site full of frequencies and impedances.
 * JetBrains Mono for anything that is a value rather than prose.
 */
const sans = Sora({
  variable: "--font-sans-stack",
  subsets: ["latin"],
  display: "swap",
});

const mono = JetBrains_Mono({
  variable: "--font-mono-stack",
  subsets: ["latin"],
  display: "swap",
});

export const metadata: Metadata = {
  metadataBase: new URL(site.url),
  title: {
    default: `${site.name} — ${site.tagline}`,
    template: `%s · ${site.name}`,
  },
  description: site.description,
  keywords: [
    "Electronics 101",
    "RF engineering",
    "RF microwave course",
    "antenna design course",
    "HFSS course",
    "RF workshop",
    "antenna design workshop",
    "electronics courses",
    "RF simulation",
    "microwave engineering",
    "RFIC",
    "MMIC",
    "PCB EMI EMC",
    "semiconductor technology",
  ],
  authors: [{ name: site.name }],
  openGraph: {
    type: "website",
    locale: site.locale,
    url: site.url,
    siteName: site.name,
    title: `${site.name} — ${site.tagline}`,
    description: site.description,
    images: [{ url: "/images/og-default.jpg", width: 1200, height: 630, alt: site.name }],
  },
  twitter: {
    card: "summary_large_image",
    title: `${site.name} — ${site.tagline}`,
    description: site.description,
    images: ["/images/og-default.jpg"],
  },
  robots: { index: true, follow: true },
  alternates: { canonical: "/" },
};

export const viewport: Viewport = {
  themeColor: [
    { media: "(prefers-color-scheme: dark)", color: "#070b14" },
    { media: "(prefers-color-scheme: light)", color: "#ffffff" },
  ],
  // zoom is never disabled — that locks out anyone who needs to magnify
  width: "device-width",
  initialScale: 1,
};

/**
 * Applied before first paint so a stored theme does not flash. It has to run
 * ahead of hydration, which is why <html> carries suppressHydrationWarning:
 * the server cannot know which theme this particular browser chose.
 */
const themeScript = `try{var t=localStorage.getItem('e101-theme');if(t==='light'||t==='dark')document.documentElement.dataset.theme=t}catch(e){}`;

/** Which prices to show: see components/ui/Regional.tsx. Also before first paint, so no wrong price flashes. */
const regionScript = `(function(){var r;try{r=localStorage.getItem('e101-region')}catch(e){}if(r!=='in'&&r!=='abroad'){try{r=/^Asia\\/(Kolkata|Calcutta)$/.test(Intl.DateTimeFormat().resolvedOptions().timeZone)?'in':'abroad'}catch(e){return}}document.documentElement.dataset.region=r})()`;

export default function RootLayout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  const orgJsonLd = {
    "@context": "https://schema.org",
    "@type": "EducationalOrganization",
    name: site.name,
    description: site.description,
    url: site.url,
    slogan: site.tagline,
    logo: `${site.url}/brand/icon-512.png`,
    // Social profiles, so search engines can tie the site to its accounts.
    // Derived from the socials config, so it only ever lists live links.
    sameAs: socials
      .filter((s) => s.profile !== false)
      .map((s) => s.href)
      .filter((href): href is string => href !== null),
  };

  return (
    <html
      lang="en"
      className={`${sans.variable} ${mono.variable} h-full antialiased`}
      suppressHydrationWarning
    >
      <head>
        {/*
          GitHub Pages cannot set response headers, so the policy goes in a
          meta tag. That covers everything except frame-ancestors, which is
          header-only and is therefore NOT enforced here — clickjacking
          protection needs a proxy (Cloudflare) in front of Pages.

          'unsafe-inline' is required for scripts: Next's hydration bootstrap
          and the pre-paint theme script are both inline. The policy still
          earns its place by pinning script-src to 'self', so an injected
          <script src="https://evil..."> is refused outright.
        */}
        <meta
          httpEquiv="Content-Security-Policy"
          content={[
            "default-src 'self'",
            "base-uri 'self'",
            "object-src 'none'",
            "img-src 'self' data:",
            "font-src 'self' data:",
            "style-src 'self' 'unsafe-inline'",
            "script-src 'self' 'unsafe-inline'",
            // the Insider Network sign-up worker (src/components/insider) and
            // the RF Career Connect worker (src/components/careers, contact form)
            `connect-src 'self' https://e101-insider.sanuroybhs.workers.dev ${CAREERS_API}`,
            "form-action 'self'",
            "upgrade-insecure-requests",
          ].join("; ")}
        />
        <script dangerouslySetInnerHTML={{ __html: themeScript }} />
        <script dangerouslySetInnerHTML={{ __html: regionScript }} />
        {/* Scroll reveals start hidden and are shown by JS. With scripting
            off nothing would ever show them, so force them visible. */}
        <noscript>
          <style>{`.reveal-item{opacity:1;transform:none}`}</style>
        </noscript>
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: jsonLdScript(orgJsonLd) }}
        />
      </head>
      <body className="flex min-h-full flex-col font-sans">
        <BookBanner />
        <Navbar />
        <main id="main" className="flex-1">
          {children}
        </main>
        <Footer />
        <InsiderLoader />
      </body>
    </html>
  );
}
