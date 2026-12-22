import { ButtonLink, Card } from "@/components/ui/primitives";
import { ABROAD, INDIA } from "@/components/ui/Regional";
import { RegionSwitch } from "@/components/ui/RegionSwitch";
import { cn } from "@/lib/utils";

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

export function BuyOptions() {
  return (
    <>
      <div className={cn(INDIA, "mt-10 grid gap-6 lg:grid-cols-2")}>
        {tiers.map((t) => (
          <Card key={t.label} className="flex h-full flex-col p-6">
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
        ))}
      </div>
      <Card className={cn(ABROAD, "mt-10 flex flex-col items-start gap-4 p-6 sm:flex-row sm:items-center sm:justify-between")}>
        <div>
          <h3 className="text-xl font-bold">Outside India</h3>
          <p className="mt-1 text-sm text-muted">US$24 · recordings + files · card, PayPal or Apple Pay</p>
        </div>
        <ButtonLink href={PAYPAL} external size="lg">
          Pay US$24.00 with PayPal
        </ButtonLink>
      </Card>
      <RegionSwitch className="mt-6" />
    </>
  );
}
