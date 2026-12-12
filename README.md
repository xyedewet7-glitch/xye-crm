# Northdesk CRM

A full-featured CRM built on Next.js 15 (App Router), TypeScript, Tailwind
CSS, and Supabase (Postgres + Auth). Every table is your existing schema —
`profiles`, `customers`, `tasks`, `notes`, `deals` — with no mock data
anywhere in the app.

**Modules:** Authentication · Dashboard · Customers · Deals (Kanban) ·
Tasks · Notes · Calendar · Settings

---

## 1. Prerequisites

- Node.js 20+ and npm
- A Supabase project (free tier is fine) with the five tables above already
  created

## 2. Installation

```bash
npm install
```

## 3. Environment variables

```bash
cp .env.local.example .env.local
```

Fill in `.env.local` with your Supabase project's URL and anon key, found
under **Project Settings → API** in the Supabase dashboard:

```
NEXT_PUBLIC_SUPABASE_URL=https://your-project-ref.supabase.co
NEXT_PUBLIC_SUPABASE_ANON_KEY=your-anon-public-key
```

Both variables are safe to expose to the browser (that's what `NEXT_PUBLIC_`
means) — Supabase's anon key is designed for client-side use, and every
table is protected by Row Level Security (step 4), so the key alone can't
read or write another user's data.

## 4. Database setup

Two SQL migrations live in `supabase/migrations/`. Run them **in order**, in
the Supabase SQL Editor (or via `supabase db push` if you use the CLI):

1. **`0001_enable_rls.sql`** — enables Row Level Security on all five tables
   and adds policies scoping every row to `auth.uid() = user_id` (or
   `= id` for `profiles`). Also adds a trigger that auto-creates a
   `profiles` row whenever someone signs up. **This does not rename or
   restructure any of your tables** — it only adds security.
2. **`0002_add_customers_created_at.sql`** — adds a `created_at` column to
   `customers` (it didn't have one originally). Needed for the "date added"
   column, filter, and sort on the Customers page. Non-destructive:
   existing rows backfill with `now()`.

Without these migrations the app still runs, but the database itself won't
enforce per-user data isolation, and the Customers page will error on the
missing column.

### Auth redirect URL

In Supabase → **Authentication → URL Configuration**, set your **Site URL**
and add `/auth/callback` as a **Redirect URL** — e.g.
`http://localhost:3000/auth/callback` locally, plus your production domain
once deployed. This is required for password-reset emails to work.

If you want to skip email confirmation during development, disable
"Confirm email" under **Authentication → Providers → Email** — otherwise new
signups need to click a confirmation link before they can sign in.

## 5. Running locally

```bash
npm run dev
```

Visit `http://localhost:3000` — you'll land on `/login` if signed out, or
`/dashboard` if signed in. Create an account via `/signup` to get started.

To verify the project builds cleanly (recommended before deploying):

```bash
npm run typecheck   # tsc --noEmit
npm run build        # next build
```

## 6. Deploying to Vercel

1. Push this project to a Git repository (GitHub, GitLab, or Bitbucket).
2. In [Vercel](https://vercel.com), click **Add New → Project** and import
   the repository. Vercel auto-detects Next.js — no build config needed.
3. Under **Environment Variables**, add the same two variables from step 3:
   - `NEXT_PUBLIC_SUPABASE_URL`
   - `NEXT_PUBLIC_SUPABASE_ANON_KEY`
4. Deploy.
5. Back in Supabase → **Authentication → URL Configuration**, add your new
   Vercel domain (e.g. `https://your-app.vercel.app/auth/callback`) as a
   Redirect URL — password reset and email confirmation links won't work
   without this.

No other configuration is required. The app has no server-side secrets
(the Supabase anon key + RLS is the entire security model), so there's
nothing else to set as a Vercel secret.

## 7. Project structure

```
src/
  app/
    (auth)/                    # login, signup, forgot/reset password — public routes
      login/, signup/, forgot-password/, reset-password/
    auth/callback/              # exchanges the Supabase auth code for a session
    (app)/                      # everything behind the sidebar — protected by middleware
      dashboard/
      customers/[id]/           # customer detail: info, deals, tasks, notes
      deals/                    # Kanban board + list view
      tasks/
      notes/
      calendar/
      settings/
      error.tsx                 # in-app error boundary (keeps sidebar visible)
    error.tsx                   # root error boundary (auth pages, etc.)
    global-error.tsx             # catches errors in the root layout itself
    not-found.tsx                 # global 404
    layout.tsx                    # fonts, ThemeProvider, QueryProvider, ToastProvider
  components/
    ui/                         # Button, Input, Card, Dialog, DropdownMenu, Pagination...
    layout/                     # Sidebar, Topbar, AppShell, UserMenu
    auth/, customers/, deals/, tasks/, notes/, calendar/, settings/, dashboard/
  hooks/
    use-customers.ts, use-deals.ts, use-tasks.ts, use-notes.ts,
    use-calendar.ts, use-profile.ts, use-debounced-value.ts
    # TanStack Query hooks — each owns its own fetching, caching, and
    # mutations (with optimistic updates for drag-and-drop and checkboxes)
  lib/
    supabase/                   # client.ts (browser), server.ts (RSC/actions), middleware.ts
    data/                       # server-side data-fetching (dashboard, customer detail)
    types/database.types.ts      # hand-written types matching your exact schema
    validations/                 # Zod schemas, one per form
    markdown.ts                  # lightweight markdown-subset parser (notes rich text)
    utils.ts
  middleware.ts                  # route protection, runs on every request
supabase/migrations/              # the two SQL files from step 4
```

### Data flow, in short

- **Server Components** (dashboard, customer detail page) fetch directly
  with a server-side Supabase client — fast, no client-side waterfall, and
  still RLS-scoped.
- **Interactive pages** (Customers, Deals, Tasks, Notes, Calendar) use
  TanStack Query with a browser Supabase client, giving instant search
  filtering, optimistic updates (drag-and-drop on the Kanban board, task
  checkboxes), and automatic cache invalidation after every mutation.
- Every query — server or client — goes through the anon key and is
  therefore subject to Row Level Security. There is no service-role key
  anywhere in this codebase.

### Notes on two intentional design choices

- **Notes rich text**: `notes.content` is a plain `text` column, so
  formatting (bold, italic, bullet/numbered lists) is stored as lightweight
  markdown and rendered with a small custom parser (`lib/markdown.ts`) —
  no WYSIWYG library, no `dangerouslySetInnerHTML`, no schema change.
- **Task status**: `tasks` has no `status` column. "Overdue" / "Due today" /
  "Due this week" are derived from `due_date` + `completed` at render time
  (`getTaskUrgency` in `lib/utils.ts`), not stored.

## 8. Extending the app

The structure is meant to make the next feature additive, not a rewrite:

- **New table/module**: add a `Database` type in
  `lib/types/database.types.ts`, a `use-{feature}.ts` hook following the
  existing pattern (list query + CRUD mutations + toast on success/error),
  a route under `app/(app)/`, and a nav entry in
  `components/layout/nav-items.ts`.
- **AI features**: the Notes and Tasks data hooks are natural integration
  points — e.g. an AI-generated task summary would slot into
  `hooks/use-notes.ts` next to the existing mutations.
- **Team accounts**: would need a `workspace_id` (or similar) added to each
  table and RLS policies updated accordingly — the current policies are all
  centralized in `supabase/migrations/0001_enable_rls.sql`, so that's the
  one place to change.
