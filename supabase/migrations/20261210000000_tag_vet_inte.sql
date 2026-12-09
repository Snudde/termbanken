-- Lägger till taggen "Vet inte" i listan över tillåtna taggar.
-- Kör i Supabase SQL Editor (eller `npx supabase db push`) INNAN appen med den nya taggen publiceras.
-- Håll listan i synk med src/lib/tags.ts.

alter table public.terms drop constraint if exists terms_tag_check;

alter table public.terms add constraint terms_tag_check check (tag in (
  'Frontend', 'Backend', 'Arkitektur', 'DevOps', 'Moln',
  'Säkerhet', 'Data', 'Verktyg', 'Affär', 'Vet inte'));
