-- Visningsnamn för användarna, så att korten kan visa "Tillagd av Jesper".
-- Kör den här filen i Supabase (SQL Editor), efter 20261209000000_terms.sql.

create table public.profiles (
  id   uuid primary key references auth.users (id) on delete cascade,
  name text not null check (char_length(name) between 1 and 50)
);

-- Inloggade får läsa namnen. Ändringar görs bara här i SQL Editor.
alter table public.profiles enable row level security;

create policy "Inloggade kan läsa namn"
  on public.profiles for select to authenticated using (true);

-- Sätt ett namn per e-postadress (byt ut adresserna och kör):
--
-- insert into public.profiles (id, name)
-- select id, v.name
-- from auth.users
-- join (values
--   ('jesper@example.com', 'Jesper'),
--   ('anna@example.com',   'Anna'),
--   ('kalle@example.com',  'Kalle')
-- ) as v(email, name) on lower(auth.users.email) = lower(v.email)
-- on conflict (id) do update set name = excluded.name;
