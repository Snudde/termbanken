# Termbanken

Orden vi hör på LIA:n, dag för dag. Lägg in en term med beskrivning och tagg, så hamnar den
som ett kort på veckans tidslinje. Klicka på ett kort för att läsa förklaringen, eller låt AI
skriva en förklaring i webbutvecklingssammanhang.

Under fliken **Quiz** slumpas ett kort fram. Du förklarar termen med egna ord, och AI bedömer
svaret som *rätt*, *delvis* eller *fel* mot bankens beskrivning, generöst med ordval men noga med sakfel.

**Stack:** Vite + React + TypeScript · Supabase (Postgres, realtid, inloggning, Edge Function för AI) · GitHub Pages

```
Webbläsaren (GitHub Pages)
   │  React-appen, statiska filer
   ├──► Supabase Postgres   termer, skyddade med RLS (bara inloggade)
   ├──◄ Supabase Realtime   nya/ändrade termer dyker upp hos alla direkt
   └──► Edge Functions "describe" och "grade" ──► Claude API   (API-nyckeln finns bara här)
```

## Kom igång lokalt (demoläge)

```bash
npm install
npm run dev
```

Utan Supabase-nycklar körs appen i **demoläge**: exempeltermerna visas och allt du lägger till
sparas bara i din webbläsare. AI-knapparna syns inte i demoläget, och i quizet bedömer du dig själv.

## Koppla Supabase (delad bank)

1. **Skapa ett projekt** på [supabase.com](https://supabase.com) (gratisnivån räcker).
2. **Skapa tabellen:** öppna *SQL Editor*, klistra in
   [`supabase/migrations/20261209000000_terms.sql`](supabase/migrations/20261209000000_terms.sql) och kör.
   Vill ni ha med era första termer, kör sedan [`supabase/seed.sql`](supabase/seed.sql).
   Kör också [`supabase/migrations/20261209010000_profiles.sql`](supabase/migrations/20261209010000_profiles.sql)
   och sätt ett namn per e-postadress med insert-satsen längst ner i filen. Då visar korten "Tillagd av …".
   Kör sedan de övriga filerna i `supabase/migrations/` i namnordning, bland annat
   [`20261210010000_quiz_answers.sql`](supabase/migrations/20261210010000_quiz_answers.sql) för quizets topplista.
3. **Nycklar lokalt:** kopiera `.env.example` till `.env.local` och fyll i *Project URL* och
   *anon/publishable key* från *Project Settings → API*.
4. **Inloggning:** under *Authentication → Sign In / Providers*:
   - stäng av *Allow new users to sign up*, så kan bara inbjudna logga in
   - bjud in gruppen under *Authentication → Users → Invite user*
   - lägg till appens adresser under *Authentication → URL Configuration → Redirect URLs*,
     t.ex. `http://localhost:5173/` och `https://<användare>.github.io/<repo>/`
5. Starta om `npm run dev`. Nu visas inloggningen, och efter inloggning ser alla samma bank.

## AI (Edge Functions)

Två funktioner anropar Claude. Nyckeln till Claude ligger som hemlighet i Supabase, aldrig i frontend-koden.

| Funktion | Gör |
|---|---|
| [`describe`](supabase/functions/describe/index.ts) | Skriver en AI-beskrivning av en term |
| [`grade`](supabase/functions/grade/index.ts) | Bedömer ett quizsvar: rätt, delvis eller fel, plus en kort kommentar |

```bash
npx supabase login
npx supabase link --project-ref <ditt-project-ref>
npx supabase secrets set ANTHROPIC_API_KEY=<din-nyckel>
npx supabase functions deploy describe
npx supabase functions deploy grade
```

API-nyckel skapar ni på [platform.claude.com](https://platform.claude.com). Funktionerna svarar bara
inloggade användare. Funktionerna följer **inte** med när ni pushar till GitHub; kör `deploy` igen
när ni ändrat i dem. Saknas `grade` eller svarar den inte, får man bedöma sig själv i quizet.

- **Modell:** `claude-opus-5-5` med `effort: 'low'`, eftersom förklaringarna är korta. Vill ni
  sänka kostnaden ytterligare kan ni byta till `claude-haiku-5-5` i `index.ts`.
- **Reservmodell:** om Claude avböjer en förfrågan av säkerhetsskäl kör API:t automatiskt om den
  på en reservmodell (`fallbacks: 'default'`). Ta bort de två raderna om ni inte vill ha det.

## Publicera på GitHub Pages

1. Lägg koden i ett GitHub-repo och pusha till `main`.
2. *Settings → Pages → Source:* välj **GitHub Actions**.
3. *Settings → Secrets and variables → Actions → Variables:* lägg till
   `VITE_SUPABASE_URL` och `VITE_SUPABASE_ANON_KEY`.
4. Workflowet i [`.github/workflows/deploy.yml`](.github/workflows/deploy.yml) bygger och publicerar
   vid varje push. Adressen blir `https://<användare>.github.io/<repo>/`.

> En GitHub Pages-sida är publik, men utan inloggning visas bara inloggningsrutan.
> Termerna skyddas av databasens regler (RLS), inte av att adressen är hemlig.
> Kolla vad företaget säger om att skriva interna system- och projektnamn i banken.

## Ändra taggbanken

Taggarna finns i [`src/lib/tags.ts`](src/lib/tags.ts). Lägger ni till eller byter namn på en tagg,
uppdatera också `check`-villkoret på kolumnen `tag` i databasen.

## Projektstruktur

```
src/
  App.tsx                 inloggning, sidhuvud, flikar, mörkt läge
  components/
    Board.tsx             huvudvyn: tidslinje + formulär + öppet kort, eller quizet
    Quiz.tsx              slumpat kort, fritextsvar, AI-bedömning
    WeekTimeline.tsx      veckans kolumner med kort
    TermForm.tsx          ny/redigera term, AI-förslag
    TermDialog.tsx        det öppna kortet
    Login.tsx             inloggning med e-postlänk
  hooks/                  useTerms (data + realtid), useTheme, useTab (#quiz i adressen)
  lib/
    supabaseRepo.ts       läsa/skriva termer i Supabase
    demoRepo.ts           samma gränssnitt, men localStorage
    ai.ts                 anropar Edge Functions
supabase/
  migrations/             tabell, regler (RLS), realtid
  functions/describe/     AI-beskrivning (Deno)
  functions/grade/        AI-bedömning i quizet (Deno)
```
