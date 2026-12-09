-- Valfritt: era första termer från LIA-anteckningarna (vecka 50, 2026).
-- Kör efter migrationen, i SQL Editor.

insert into public.terms (term, tag, day, description) values
  ('Horisontell och vertikal integration', 'Affär', '2026-12-07', 'Två sätt för ett företag att växa. Vertikal: man tar över fler led i sin egen värdekedja. Horisontell: man går ihop med företag i samma led, ofta konkurrenter.'),
  ('Inversion of Control (IoC)', 'Arkitektur', '2026-12-07', 'Ramverket styr flödet och skapar dina beroenden i stället för att din kod gör det själv. Dependency Injection är det vanligaste sättet.'),
  ('Infrastructure as Code (IaC)', 'DevOps', '2026-12-07', 'Servrar, nätverk och databaser beskrivs i versionshanterade kodfiler i stället för att klickas fram i en portal.'),
  ('IDP', 'DevOps', '2026-12-07', 'Två vanliga betydelser: Internal Developer Platform (intern självbetjäningsplattform för utvecklare) eller Identity Provider (sköter inloggning och tokens). Kontexten avgör.'),
  ('Databricks', 'Data', '2026-12-08', 'Molnplattform för data engineering, analys och maskininlärning byggd kring Apache Spark.'),
  ('BFF (Backend For Frontend)', 'Arkitektur', '2026-12-08', 'Ett backend-lager byggt för en specifik frontend, som hämtar och formar data från flera tjänster.'),
  ('MFA (Multi Factor Authentication)', 'Säkerhet', '2026-12-08', 'Inloggning som kräver minst två olika typer av bevis, t.ex. lösenord plus kod i mobilen.'),
  ('Micro-frontends', 'Frontend', '2026-12-08', 'En stor frontend delas upp i fristående delar som olika team äger och deployar själva.'),
  ('Reverse proxy (YARP)', 'Backend', '2026-12-08', 'En server som tar emot alla anrop och skickar dem vidare till rätt tjänst. YARP är Microsofts .NET-bibliotek för det.'),
  ('Vertical split', 'Frontend', '2026-12-08', 'Micro-frontends delas upp så att varje team äger hela sidor, en micro-frontend per URL.'),
  ('Shadow DOM', 'Frontend', '2026-12-08', 'Ger ett element ett eget inkapslat DOM-träd, så att CSS inte läcker in eller ut. Grunden för Web Components.')
on conflict do nothing;
