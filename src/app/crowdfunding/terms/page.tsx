import Link from "next/link";
import { buildMetadata } from "@/lib/metadata";
import {
  CONTACT_EMAIL,
  CONTACT_PHONE,
  POSTAL_ADDRESS,
  WHATSAPP_URL,
} from "@/lib/site";

export const metadata = buildMetadata({
  title: "Terms & Refund Policy",
  description:
    "Terms for donating to RIVAL ITS: how donations and supporter packages work, our refund policy, and how we handle your data.",
  path: "/crowdfunding/terms",
});

export default function TermsPage() {
  return (
    <main className="mx-auto flex max-w-3xl flex-col gap-8 px-4 py-16 text-sm leading-relaxed text-white/80 sm:px-6 sm:text-base lg:px-8">
      <header className="flex flex-col gap-2">
        <h1 className="text-3xl font-bold text-white">
          Terms &amp; Refund Policy
        </h1>
        <p className="text-white/50">
          For donations made through rivalits.com/crowdfunding
        </p>
      </header>

      <Section title="Who we are">
        <p>
          RIVAL ITS is the robotics rover research team of Institut Teknologi
          Sepuluh Nopember (ITS), Surabaya. This campaign raises funds to build
          the rover we take to the Australian Rover Challenge and the Indonesian
          Robot Contest.
        </p>
      </Section>

      <Section title="Donations">
        <ul className="flex list-disc flex-col gap-2 pl-5">
          <li>
            Donations are voluntary contributions to the team. All amounts are
            in Indonesian Rupiah (IDR).
          </li>
          <li>
            Payments are processed by Midtrans, a licensed Indonesian payment
            gateway. We never see or store your card, bank or e-wallet details.
          </li>
          <li>
            A donation is complete once Midtrans confirms the payment. Unpaid or
            expired payments are not charged.
          </li>
        </ul>
      </Section>

      <Section title="Supporter packages">
        <ul className="flex list-disc flex-col gap-2 pl-5">
          <li>
            Each package lists what you receive on the{" "}
            <Link
              href="/crowdfunding/support"
              className="underline hover:text-white"
            >
              support page
            </Link>
            . Merchandise is shipped to the address you give, within Indonesia.
          </li>
          <li>
            We contact you by email or WhatsApp to confirm your details and when
            your package will be sent.
          </li>
          <li>
            Name placements use the name you entered when donating. Tell us
            before we produce them if you want it changed.
          </li>
        </ul>
      </Section>

      <Section title="Refunds">
        <ul className="flex list-disc flex-col gap-2 pl-5">
          <li>
            Completed donations are not refundable, as the funds go straight
            into building the rover.
          </li>
          <li>
            If you were charged twice or charged the wrong amount by mistake,
            contact us within 7 days of the payment with your Order ID. Once we
            confirm it, we refund the difference to your bank account or
            e-wallet.
          </li>
          <li>
            If we cannot deliver a package&apos;s merchandise, we offer you a
            replacement or a refund of the package price.
          </li>
        </ul>
      </Section>

      <Section title="Your data">
        <p>
          We ask for your name, email, phone number and, for packages, your
          shipping address. We use them only to process your donation, deliver
          your package and contact you about it. They are shared with Midtrans
          to process the payment and are never sold.
        </p>
      </Section>

      <Section title="Contact">
        <p>
          {POSTAL_ADDRESS}
          <br />
          Email:{" "}
          <a
            href={`mailto:${CONTACT_EMAIL}`}
            className="underline hover:text-white"
          >
            {CONTACT_EMAIL}
          </a>
          <br />
          WhatsApp:{" "}
          <a
            href={WHATSAPP_URL}
            target="_blank"
            rel="noopener noreferrer"
            className="underline hover:text-white"
          >
            {CONTACT_PHONE}
          </a>
        </p>
      </Section>
    </main>
  );
}

function Section({
  title,
  children,
}: {
  title: string;
  children: React.ReactNode;
}) {
  return (
    <section className="flex flex-col gap-3">
      <h2 className="text-xl font-semibold text-white">{title}</h2>
      {children}
    </section>
  );
}
