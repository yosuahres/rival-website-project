import Image from "next/image";
import { withBasePath } from "@/lib/base-path";
import { buildMetadata } from "@/lib/metadata";

const QRIS_SRC = "/assets/code.jpeg";

// Without its own metadata the page inherits the section layout's, whose
// canonical is /crowdfunding — which would mark this page as a duplicate.
export const metadata = buildMetadata({
  title: "Support Us",
  description:
    "Donate to RIVAL ITS by scanning our QRIS code. Every contribution helps build the rover we take to the Australian Rover Challenge.",
  path: "/crowdfunding/support",
  keywords: ["donate RIVAL ITS", "RIVAL ITS QRIS", "support ITS rover team"],
});

export default function SupportPage() {
  return (
    <main className="mx-auto flex max-w-3xl flex-col items-center gap-10 px-4 py-16 sm:px-6 lg:px-8">
      <div className="w-full overflow-hidden rounded-2xl">
        <Image
          src="/assets/web-banner/zero-banner.jpg"
          alt="Rival ITS Banner"
          width={1200}
          height={400}
          className="h-auto w-full object-cover"
          priority
        />
      </div>

      <p className="bg-gradient-to-r from-[#bdb88e] via-[#ffffff] to-[#8eac7a] bg-clip-text text-center text-lg font-bold tracking-tight text-transparent">
        #SupportTheDream
      </p>

      <p className="-mt-6 w-full text-justify text-sm leading-relaxed text-white/80 sm:text-base">
        Welcome to the RIVAL Crowd Funding! Space exploration is our shared
        dream. Starting today, you can join us in exploring space further by
        helping us build a rover, a space exploration robot! RIVAL ITS is the
        first rover team to represent Indonesia in the{" "}
        <span className="font-bold text-white">
          Australian Rover Challenge 2027
        </span>
        , international rover competition! We are currently working hard to
        design and build a rover that meets the needs of space exploration.
      </p>

      <section className="flex w-full max-w-md flex-col items-center gap-6 text-center">
        <h2 className="text-xl font-bold text-white">Scan QRIS to Donate</h2>

        <Image
          src={QRIS_SRC}
          alt="QRIS code for donating to RIVAL ITS"
          width={800}
          height={800}
          className="w-full rounded-2xl"
        />

        <a
          href={withBasePath(QRIS_SRC)}
          download="QRIS-RIVAL-ITS.jpeg"
          className="inline-flex items-center gap-2 rounded-full border border-[#8eac7a] px-6 py-2.5 text-sm font-medium text-[#8eac7a] transition-all hover:bg-[#8eac7a]/10"
        >
          <svg
            aria-hidden="true"
            width="16"
            height="16"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="2"
            strokeLinecap="round"
            strokeLinejoin="round"
          >
            <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4" />
            <polyline points="7 10 12 15 17 10" />
            <line x1="12" y1="15" x2="12" y2="3" />
          </svg>
          Download QR Code
        </a>
      </section>
    </main>
  );
}
