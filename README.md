# StudyBuddy418Y

StudyBuddy is an AI-assisted study planner for college students. A student keeps their courses and assignments in one private workspace, sees upcoming deadlines on a dashboard and weekly calendar, gets email reminders 7, 3 and 1 days before each due date, uploads lecture materials and generates AI summaries, asks an AI study assistant questions answered from their own materials, and checks a draft or code file against an assignment's requirements.

ICSI 418Y, Team 14. Live version: https://study-buddy418-y.vercel.app/

## Stack

Next.js 16 (App Router), React 19, TypeScript, Tailwind CSS 4, Supabase (Postgres with row-level security, Auth, Storage, pgvector), DeepSeek (text generation), Google Gemini (embeddings), Resend (email), Vercel (hosting and the daily cron job).

## Requirements

- Node.js 22 LTS and npm
- A Supabase project (the free tier is enough)
- API keys for DeepSeek, Google Gemini (Google AI Studio) and Resend

## 1. Install dependencies

```bash
npm ci
cp .env.example .env.local
```

## 2. Configure environment variables

Fill in `.env.local`. Every value below is a placeholder; keep real keys out of Git (`.env.local` is ignored).

| Variable | Where it comes from | Used for |
| --- | --- | --- |
| `NEXT_PUBLIC_SUPABASE_URL` | Supabase: Project Settings, API | Browser and server database access |
| `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` | Supabase: Project Settings, API Keys | Browser and server database access |
| `SUPABASE_SECRET_KEY` | Supabase: Project Settings, API Keys (secret key) | Server only: the reminder job, which has no signed-in user |
| `DEEPSEEK_API_KEY` | platform.deepseek.com | Summaries, chat answers, draft checks |
| `GEMINI_API_KEY` | aistudio.google.com | Embeddings for passage search |
| `RESEND_API_KEY` | resend.com | Reminder emails |
| `CRON_SECRET` | Any random string (`openssl rand -hex 32`) | Protects the reminder route |

Without a verified domain, Resend only delivers to the email address of the Resend account owner. To receive reminders while testing, set that address as the student's `notification_email` in the `profiles` table.

## 3. Set up the database

The schema, row-level security policies, storage bucket and search function are in `supabase/migrations` (001 to 006). Apply them to your project with the Supabase CLI:

```bash
npx supabase login
npx supabase link --project-ref your-project-ref
npx supabase db push
```

Alternatively, run each migration file in order in the Supabase SQL Editor.

In Supabase, under Authentication, URL Configuration, set the Site URL to `http://localhost:3000` (or your deployed URL) and add `http://localhost:3000/**` to the Redirect URLs, so the sign-up confirmation link works.

If you change the schema, regenerate the TypeScript types:

```bash
npx supabase gen types --lang=typescript --project-id your-project-ref > src/types/database.ts
```

## 4. Start the app

```bash
npm run dev
```

Open http://localhost:3000.

## 5. Try a core workflow

There is one user role, **Student**, and no sample data is seeded: each student starts with an empty workspace.

1. **Sign up** with a real email address and confirm it from the email Supabase sends.
2. **Add a course** (name, code, professor).
3. **Add an assignment** under that course with a due date and priority, then change its status.
4. **See deadlines** on the dashboard (Due soon) and the Calendar.
5. **Upload a material** (PDF, DOCX or TXT with selectable text) on the course page, open it, and click Generate summary.
6. **Ask the study assistant** a question about that course from Chat; the answer lists the materials and passages it used.
7. **Check a draft:** on an assignment's page, upload the assignment sheet, paste a draft or load a code file, and click Check draft.

To run the reminder job by hand (it normally runs daily at 13:00 UTC on Vercel):

```bash
curl -H "Authorization: Bearer $CRON_SECRET" http://localhost:3000/api/reminders/send
```

It emails each student their assignments due in exactly 7, 3 or 1 days (rounded up) that have not been reminded yet.

## Checks

```bash
npx tsc --noEmit
npm run lint
npm run build
```

There is no automated test suite; the manual test results are in the final report.

## Deploying

The app is deployed on Vercel from the `main` branch. Add every variable from step 2 in the Vercel project's Environment Variables, and set the Supabase Site URL and Redirect URLs to the deployed address. `vercel.json` schedules the reminder job; Vercel sends the `CRON_SECRET` header automatically.

## Known limits

- A failed reminder email is retried only if the job runs again the same day.
- On Vercel, uploads larger than 4.5 MB are refused by the platform before the app's 10 MB check.
- Resend delivers only to the account owner's address until a domain is verified.
