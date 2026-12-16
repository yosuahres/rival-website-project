-- ============================================================
-- Rival Crowdfunding — Supabase schema
-- Run this in the Supabase SQL Editor on a fresh project.
--
-- Only the progress-bar figures live in the database. Donations are
-- taken through the static QRIS code on /crowdfunding/support and are
-- not recorded by the site.
-- ============================================================

-- ── site_settings ───────────────────────────────────────────
-- Single-row table holding the numbers the landing-page progress bar
-- shows. Both are edited by hand from /crowdfunding/admin.
-- The `check (id = 1)` keeps it a singleton: there can only ever be one row.
create table if not exists public.site_settings (
  id             smallint primary key default 1 check (id = 1),
  current_amount numeric not null default 0        check (current_amount >= 0),
  goal_amount    numeric not null default 50000000 check (goal_amount > 0),
  updated_at     timestamptz not null default now()
);

insert into public.site_settings (id, current_amount, goal_amount)
values (1, 3100000, 50000000)
on conflict (id) do nothing;

-- ── Row Level Security ──────────────────────────────────────
-- World-readable (the landing page renders them), but no
-- INSERT/UPDATE/DELETE policy — writes go through /api/settings, which
-- uses the service role key and therefore bypasses RLS.
alter table public.site_settings enable row level security;

drop policy if exists "site settings readable by anyone" on public.site_settings;
create policy "site settings readable by anyone"
  on public.site_settings for select using (true);
