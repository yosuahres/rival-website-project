import Link from "next/link";
import {
  CONTACT_EMAIL,
  CONTACT_PHONE,
  POSTAL_ADDRESS,
  WHATSAPP_URL,
} from "@/lib/site";

/**
 * The crowdfunding section's own footer, standing in for the site footer (see
 * layouts/Layout.tsx). Payment providers review these pages, so who runs the
 * campaign, how to reach them, and the terms are always one glance away.
 */
export default function Footer() {
  return (
    <footer className="w-full border-t border-white/10 px-4 py-10 md:px-8">
      <div className="mx-auto flex max-w-[1400px] flex-col gap-6 text-sm text-white/60 md:flex-row md:items-start md:justify-between">
        <div className="flex flex-col gap-1">
          <p className="font-semibold text-white">RIVAL ITS</p>
          <p>
            Robotics rover research team, Institut Teknologi Sepuluh Nopember
          </p>
          <p>{POSTAL_ADDRESS}</p>
        </div>

        <div className="flex flex-col gap-1">
          <p className="font-semibold text-white">Contact</p>
          <a href={`mailto:${CONTACT_EMAIL}`} className="hover:text-white">
            {CONTACT_EMAIL}
          </a>
          <a
            href={WHATSAPP_URL}
            target="_blank"
            rel="noopener noreferrer"
            className="hover:text-white"
          >
            WhatsApp {CONTACT_PHONE}
          </a>
        </div>

        <div className="flex flex-col gap-1">
          <p className="font-semibold text-white">Donations</p>
          <Link href="/crowdfunding/terms" className="hover:text-white">
            Terms &amp; Refund Policy
          </Link>
          <p>Payments processed securely by Midtrans.</p>
        </div>
      </div>
    </footer>
  );
}
