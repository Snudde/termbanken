-- Quizsvar: ett rad per bedömt svar. Topplistan, sviten och "svåraste termerna"
-- räknas fram ur den här tabellen i appen.
-- Kör den här filen i Supabase (SQL Editor), efter de tidigare migrationerna.

create table public.quiz_answers (
  id         bigint generated always as identity primary key,
  user_id    uuid not null default auth.uid() references auth.users (id) on delete cascade,
  -- Tas termen bort behålls poängen, men svaret hör inte längre till någon term.
  term_id    uuid references public.terms (id) on delete set null,
  verdict    text not null check (verdict in ('rätt', 'delvis', 'fel')),
  created_at timestamptz not null default now()
);

create index quiz_answers_created_idx on public.quiz_answers (created_at);
create index quiz_answers_term_idx on public.quiz_answers (term_id);

-- Alla inloggade ser allas svar (det är en topplista), men man kan bara
-- spara svar i sitt eget namn. Svar går inte att ändra eller ta bort från appen.
alter table public.quiz_answers enable row level security;

create policy "Inloggade kan läsa svar"
  on public.quiz_answers for select to authenticated using (true);

create policy "Man sparar bara egna svar"
  on public.quiz_answers for insert to authenticated with check (user_id = auth.uid());

-- Realtid: topplistan uppdateras när en kollega svarar.
alter publication supabase_realtime add table public.quiz_answers;
