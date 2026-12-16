import { createClient } from "@/lib/supabase/server";

export interface SiteSettings {
  current_amount: number;
  goal_amount: number;
}

/** Values used before the settings row exists (or if Supabase is unreachable). */
export const DEFAULT_SETTINGS: SiteSettings = {
  current_amount: 3_100_000,
  goal_amount: 50_000_000,
};

/**
 * How long the progress figures may hold up a render. One row by primary key
 * comes back well inside this; past it we fall back to the defaults.
 */
const SETTINGS_TIMEOUT_MS = 3_000;

/**
 * Reads the single public.site_settings row. Falls back to DEFAULT_SETTINGS so
 * the landing page still renders a sane progress bar if the query fails.
 *
 * Retries are off and the request is capped: supabase-js otherwise retries a
 * failed GET with 1s/2s/4s backoff, so an unreachable project held every
 * /crowdfunding render for about seven seconds before falling back anyway.
 */
export async function getSiteSettings(): Promise<SiteSettings> {
  const supabase = await createClient();

  const { data, error } = await supabase
    .from("site_settings")
    .select("current_amount, goal_amount")
    .eq("id", 1)
    .retry(false)
    .abortSignal(AbortSignal.timeout(SETTINGS_TIMEOUT_MS))
    .maybeSingle();

  if (error) {
    console.error("Failed to load site settings:", error);
    return DEFAULT_SETTINGS;
  }

  if (!data) return DEFAULT_SETTINGS;

  return {
    current_amount: Number(data.current_amount),
    goal_amount: Number(data.goal_amount),
  };
}
