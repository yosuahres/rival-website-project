import Image from "next/image";
import DonationForm from "@/components/crowdfunding/DonationForm";
import { buildMetadata } from "@/lib/metadata";

// Without its own metadata the page inherits the section layout's, whose
// canonical is /crowdfunding — which would mark this page as a duplicate.
export const metadata = buildMetadata({
  title: "Support Us",
  description:
    "Donate to RIVAL ITS with QRIS, e-wallet or bank transfer. Pick a supporter package or any amount to help build the rover for the Australian Rover Challenge.",
  path: "/crowdfunding/support",
  keywords: [
    "donate RIVAL ITS",
    "RIVAL ITS supporter package",
    "support ITS rover team",
  ],
});

export default function SupportPage() {
  return (
    <main className="mx-auto flex max-w-3xl flex-col items-center gap-10 px-4 py-16 sm:px-6 lg:px-8">
      <DonationForm intro={<Intro />} />
    </main>
  );
}

function Intro() {
  return (
    <>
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
    </>
  );
}
