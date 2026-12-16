import { ProgressBarSkeleton } from "@/components/crowdfunding/ProgressBar";

// Shown the moment a link into /crowdfunding is clicked. The section is
// rendered per request, so without this the click appeared to do nothing
// until the server answered. Mirrors the landing page's layout so the swap
// to the real page does not jump.
export default function CrowdfundingLoading() {
  return (
    <main className="mx-auto flex max-w-7xl flex-col items-center gap-10 px-4 py-20 sm:px-6 lg:px-8">
      <div className="h-9 w-72 animate-pulse rounded-lg bg-white/10 sm:h-10 md:h-12" />
      <div className="-mt-8 h-6 w-60 animate-pulse rounded bg-white/10" />
      <ProgressBarSkeleton />
      <div className="h-[52px] w-44 animate-pulse rounded-full bg-white/10" />
      <div
        className="w-full max-w-2xl animate-pulse rounded-2xl bg-white/10"
        style={{ aspectRatio: "3 / 1" }}
      />
    </main>
  );
}
