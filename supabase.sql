-- Soundscape-Befragung: Tabelle für die Antworten
-- In Supabase unter „SQL Editor“ einfügen und einmal ausführen.
--
-- Sicherheitsprinzip: Anonyme Besucher:innen (Rolle "anon", also der öffentliche
-- Schlüssel in der App) dürfen nur EINFÜGEN. Lesen, Ändern und Löschen sind nur
-- im Supabase-Dashboard bzw. mit angemeldetem Projektzugang möglich.

create table if not exists public.responses (
  id         uuid primary key,
  created_at timestamptz not null default now(),
  app        text,
  point      text,
  phase      text,
  status     text,
  data       jsonb not null,
  -- Schutz vor Missbrauch: Größe begrenzen, Einwilligung muss vorliegen
  constraint data_size  check (octet_length(data::text) < 32000),
  constraint consent_ok check ((data->>'consent')::boolean is true),
  constraint status_ok  check (status in ('complete','partial'))
);

alter table public.responses enable row level security;

-- Nur Einfügen für anonyme Besucher:innen
drop policy if exists "anon_insert_only" on public.responses;
create policy "anon_insert_only" on public.responses
  for insert to anon
  with check (true);

revoke all on public.responses from anon;
grant insert on public.responses to anon;

-- Für die Auswertung: flache Sicht mit den wichtigsten Feldern (nur im Dashboard sichtbar)
create or replace view public.responses_flat
with (security_invoker = true) as
select
  id, created_at, point, phase, status,
  (data->>'wb_index')::int      as wb_index,
  data->>'wb_cat'               as wb_cat,
  (data->>'iso_pleasant')::float as iso_pleasant,
  (data->>'iso_eventful')::float as iso_eventful,
  (data->>'listen_sec')::int    as listen_sec,
  data->>'listen_desc'          as listen_desc,
  data
from public.responses;

revoke all on public.responses_flat from anon;

-- =====================================================================
-- Lesezugriff für das Admin-Tool (admin.html)
-- 1. Supabase → Authentication → Users → „Add user“: E-Mail und Passwort
--    anlegen, „Auto Confirm User“ aktivieren.
-- 2. Supabase → Authentication → Sign In / Providers: „Allow new users to
--    sign up“ ausschalten, damit sich niemand sonst registrieren kann.
-- 3. Unten die E-Mail-Adresse(n) eintragen und dieses Skript erneut ausführen.
-- =====================================================================
drop policy if exists "admin_read" on public.responses;
create policy "admin_read" on public.responses
  for select to authenticated
  using (lower(auth.jwt() ->> 'email') in ('admin@example.org'));

grant select on public.responses to authenticated;
