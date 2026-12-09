-- Termbanken: tabellen för termerna.
-- Kör den här filen i Supabase (SQL Editor, eller `supabase db push` med CLI).

create table public.terms (
  id             uuid primary key default gen_random_uuid(),
  term           text not null check (char_length(term) between 1 and 100),
  description    text not null default '' check (char_length(description) <= 2000),
  -- Taggbanken. Håll i synk med src/lib/tags.ts.
  tag            text not null check (tag in (
                   'Frontend', 'Backend', 'Arkitektur', 'DevOps', 'Moln',
                   'Säkerhet', 'Data', 'Verktyg', 'Affär')),
  ai_description text check (char_length(ai_description) <= 3000),
  -- Dagen termen hördes. Tidslinjen grupperar på den här.
  day            date not null default current_date,
  created_at     timestamptz not null default now(),
  created_by     uuid default auth.uid() references auth.users (id) on delete set null
);

-- Samma term får bara finnas en gång, oavsett stora och små bokstäver.
create unique index terms_term_unique on public.terms (lower(term));
create index terms_day_idx on public.terms (day);

-- Row Level Security: bara inloggade (inbjudna) användare kommer åt något.
-- Anon-nyckeln som ligger i frontend-koden ger alltså ingen åtkomst på egen hand.
alter table public.terms enable row level security;

create policy "Inloggade kan läsa"
  on public.terms for select to authenticated using (true);

create policy "Inloggade kan lägga till"
  on public.terms for insert to authenticated with check (true);

create policy "Inloggade kan ändra"
  on public.terms for update to authenticated using (true) with check (true);

create policy "Inloggade kan ta bort"
  on public.terms for delete to authenticated using (true);

-- Realtid: skicka ändringar till alla som har appen öppen.
alter publication supabase_realtime add table public.terms;
