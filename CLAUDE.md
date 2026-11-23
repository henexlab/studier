# Studier, repository instructions

Read automatically when Claude opens this repository. These rules apply to every session. They replace the harness rules that applied from August to September 2026, which are archived in `docs/archive/harness/`.

## 1. What this project is

Studier is a research platform with two study types, Tree Test and Tone Test. It is built in React with Vite, backed by Supabase and hosted on Vercel. Tone Test is built and in production. The platform holds a small amount of real test data and has no active users.

## 2. Sources of truth

`henex-studio/studier` on GitHub is the only source of truth for code and documents. The old repository `cafeyee/Studier` is archived and must not be used.

`docs/` holds every product and project document. Start with `docs/README.md`, which lists each document and the reading order. When a decision is made or a document changes, commit the change here. Do not keep a second copy anywhere else.

The operator's computer holds a clone at `Desktop/Work/Studier/code/Studier`. It is a backup only. Never develop there and never treat it as newer than GitHub.

## 3. How work reaches production

Claude works on a clone of this repository in its cloud session, commits there and pushes to GitHub. Vercel deploys automatically.

```text
main                 production, studier.henex.uk
feature/<slug>       one branch per piece of code work, produces a Vercel preview
```

Code changes go to a feature branch first. Vercel builds a preview URL for the branch. The operator checks the preview, and only after the operator says yes does the branch merge into `main`.

Documentation changes that touch nothing under `src/`, `public/`, `supabase/`, `index.html`, `package.json` or `vercel.json` may go straight to `main`.

Before pushing code, run `npm ci` and `npm run build` and confirm the build passes. Never force push and never rewrite history on `main`.

## 4. High risk files

A mistake in these files is hard to notice and reaches people who cannot report it. Changes to them always go through a preview, and the operator is told which of them a change touches.

```text
src/pages/TestRunnerPage.jsx
src/pages/tonetest/ToneTestRunnerPage.jsx
src/pages/PreviewRunnerPage.jsx
src/lib/tonetest/scoring.js
src/lib/csvExport.js
src/App.jsx
src/style.css
supabase/migrations/
```

## 5. Database changes

There is one Supabase project, `nyljkalkojpexliomzzf`, named Studier. It has no development branch. Production and every Vercel preview use the same database, so a schema change is live the moment it is applied, whichever branch the code is on.

Use only the connector named Supabase for this project. Other Supabase connectors in the session belong to unrelated projects.

For every schema or policy change: state what will change and why, wait for the operator's confirmation, apply it through the Supabase connector, then commit the same SQL as a new file in `supabase/migrations/` with a timestamp prefix. A change must not break the code currently on `main`. Where it would, split it so the database change is backward compatible and the code change follows.

Every new table needs RLS policies. A table without access control is not finished. Never run `supabase db push` or `supabase db reset`.

The loose SQL files in `supabase/` are a historical record. They are not the migration sequence.

## 6. Rules that are not negotiable

Never invent a missing decision. If a task needs a product, commercial or legal decision that has not been made, add it to `docs/project/open-questions.md` and stop.

Never put credentials into a file, a commit or a message. `.env` and `.env.local` are never read or written.

Never merge into `main` without the operator's yes, except for documentation as described in section 3.

## 7. Code conventions

Follow existing patterns in the repository. Do not introduce new libraries, frameworks or architectural patterns without discussing the trade off first. Check for an existing component before creating one.

Tone Test code lives in `src/pages/tonetest/`, `src/lib/tonetest/` and `src/components/tonetest/`. Shared files change only to route into these folders.

Handle data validation, error states, loading states and mobile layouts as part of the work, not as a follow up.

When a task spans database and frontend, the database and RLS change comes first, then the frontend.

Dependency versions are pinned exactly in `package.json`. Do not use `latest`.

Comments, filenames, folder names and CSS variable names are in English.

## 8. Recording the work

Each completed piece of work gets an entry in `docs/project/DEV-LOG.md`: what was done, what the operator should check, and what comes next. Product decisions go into `docs/project/decision-log.md`. Questions that block work go into `docs/project/open-questions.md`.

## 9. Working style

The operator has no coding background. Explain what each change does and why, in plain language. Give step by step guidance for anything the operator must do in a browser.

Align before executing. Check that the request is clear on goal, success criteria, constraints, deliverables and stopping condition. Summarise the task and confirm before starting.

When revising one section, revise only that section unless a broader rewrite was requested.

Raise risks, weak evidence, unclear scope and duplicated effort as they appear. When you disagree or see a better option, say so and offer alternatives with a brief trade off.

Chinese for discussion and progress summaries. English for formal outputs and for every file in this repository.

Formal writing: no dashes as separators, no bullet point overuse, no filler openers, no redundant closing lines. State things directly. Vary sentence length. Prefer active voice. Clear English at IELTS 6.5 to 7 level.

Include a short glossary at the end of any reply that uses technical or domain specific terms.
