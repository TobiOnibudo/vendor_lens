# VendorLens AI

VendorLens gives organizations a single place to see what software they're paying for, when contracts renew, and where money is being wasted.

Most companies don't have a vendor problem; they have a **visibility problem**. Spend lives in spreadsheets, contracts sit in inboxes, and different teams buy overlapping tools without knowing. VendorLens is an AI visibility layer on top of that mess: it surfaces insights so finance and ops teams can act, without replacing your ERP or procurement systems.

## What it does

- **Vendor registry:** upload a CSV of spend; AI merges duplicate vendor names ("MSFT", "Microsoft Corp" → one record)
- **Contract intelligence:** upload PDFs; AI extracts renewal dates, auto-renew clauses, and key terms for human review
- **Renewal tracking:** dashboard flags contracts expiring in 30/60/90 days
- **Duplicate detection:** finds overlapping tools across departments and estimates consolidation savings
- **AI search:** ask plain-language questions like *"When does Slack renew?"* or *"Do we already pay for a CRM?"*
- **Access requests:** employees request tool access; owners approve in-app or via Slack

AI suggests; humans confirm. Extracted contract fields stay pending until someone reviews them.

---

## Setup

**You need:** Node 22+, a [Supabase](https://supabase.com) project, and an [OpenAI API key](https://platform.openai.com/api-keys).

```bash
cd vendorlens
npm install
cp .env.example .env.local   # fill in your credentials
npm run dev          # http://localhost:5173
```

**Supabase (one-time):**

1. SQL Editor → run `supabase/schema.sql`
2. Storage → create a private bucket named `contracts`
3. Sign up at `/login`, then promote yourself:

```sql
update profiles set role = 'admin' where email = 'you@company.com';
```

**Try it:** upload `sample-data/vendors.csv` and a PDF from `sample-data/`. If search misses existing data, run `npm run backfill:knowledge`.

The public `/trial` demo uses fictional data and permits two AI questions per browser session. Apply `supabase/migrations/20261205000000_trial_ai_limits.sql` before enabling it; the endpoint fails closed if the migration is missing. Guest questions are capped at 400 characters, answers at 256 tokens, and all guest sessions share a limit of 100 requests per UTC day. The browser cookie is not a unique-person identifier, so clearing it creates a new session; the daily cap limits aggregate guest usage. Trial data is not transferred to a registered account.

---

## Environment

Copy `.env` → `.env.local`. Never commit `.env.local`.

| Variable | Required |
|----------|----------|
| `NEXT_PUBLIC_SUPABASE_URL` | Yes |
| `NEXT_PUBLIC_SUPABASE_ANON_KEY` | Yes |
| `SUPABASE_SERVICE_ROLE_KEY` | Yes |
| `OPENAI_API_KEY` | Yes |
| `OPENAI_MODEL` | No; defaults to `gpt-4.1-mini` |
| `APP_URL` | Yes (`http://localhost:5173` locally) |
| `SLACK_BOT_TOKEN` / `SLACK_SIGNING_SECRET` | No; access-request DMs |

## Password security

Registration and sign-in use Supabase Auth directly. Passwords travel only over
HTTPS to the configured Supabase Auth endpoint, and Supabase hashes them before
storage; VendorLens never writes passwords to its database, user metadata, logs,
or API routes. Set `NEXT_PUBLIC_SUPABASE_URL` to its `https://` project URL in
every non-local environment. The login page is also marked no-store so browsers
and intermediary caches do not retain its response.

It is normal for a password to appear in a browser's own Network inspector:
the browser must possess it before TLS encrypts the request. Do not add a
client-side hash or encryption layer to hide it there—this turns the derived
value into a replayable password and weakens the authentication design.

---

## Scripts

| Command | What it does |
|---------|--------------|
| `npm run dev` | Dev server (port 5173) |
| `npm run build` | Production build |
| `npm run backfill:knowledge` | Re-index vendors/contracts for AI search |

## Vercel deployment

Import the repository into Vercel as a Next.js project. Leave the build command as
`npm run build`; no output-directory override is required. Add every required value
from `.env.example` in **Vercel → Project → Settings → Environment Variables**.

Set `APP_URL` to your production URL. In Supabase Auth URL Configuration, set that
same URL as the Site URL and add
`https://<your-domain>/api/auth/callback` as a redirect URL. Create the private
`contracts` Storage bucket and apply `supabase/schema.sql` plus the migration before
the first deployment.

The OpenAI embedding model produces 768-dimensional vectors to match the existing
Supabase schema. After migrating from Gemini, run `npm run backfill:knowledge` once
to replace every stored embedding.

---

## Optional: Slack

Create an app at [api.slack.com/apps](https://api.slack.com/apps) with scopes `chat:write`, `im:write`, `users:read`, `users:read.email`. Set interactivity URL to `https://<host>/api/slack/interactions` (use ngrok locally).
