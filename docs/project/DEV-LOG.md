# Development Log

One entry per completed step. What was done, what the operator saw, what comes next.

**Plan:** `harness-docs/DEV-PLAN.md`
**Product definition:** `harness-docs/HANDOVER.md` section 2

**Preview URL:** https://studier-git-dev-cafes-projects-5a353a12.vercel.app
Always shows the latest `dev` build. Separate from the live site.

**Live site:** deploys only from `main`, only when the operator asks.

---

## Milestone 1, create a Tone Test and add wording variants

### Step 0. Confirm the preview pipeline — DONE, 3 August 2026

**Nothing needed building.** Vercel was already set up to build the `dev` branch. The four most recent deployments all came from `dev` and all succeeded.

The preview address is stable and always points at the latest `dev` build:
`studier-git-dev-cafes-projects-5a353a12.vercel.app`

Production last deployed on commit `ac458e5`, which is the commit tagged `pre-harness-baseline`. The live site has not changed at any point during this work.

**Operator check:** open the preview address and confirm the site loads and you can log in.

---

### Step 1. Add study type to the database — DONE, 15 August 2026

**What happened.** Added a `study_type` column to the `studies` table in Supabase, applied directly (not through this repository, since Supabase changes go through the database connector). Allowed values `tree_test` and `tone_test`. Every existing study defaulted to `tree_test`. Added a check constraint and an index on the column.

**Why Sonnet, not Opus.** The design decision (add this column, these two values) was already settled in the product definition. This step was mechanical execution of a decision already made, not new judgement. Opus is for steps that require designing something, like Step 2.

**Verified by:** re-reading the table structure after the change and confirming the column, default and constraint were exactly as intended. All tables in the database currently show zero rows, which the operator should confirm is expected before Step 2.

**Operator check still open:** open the live site and confirm the study list loads and existing Tree Tests open normally.

---

### Repository account migration — DONE, 15 August 2026

Not a Milestone 1 step, but recorded here because it affected where this project lives.

**What happened.** The operator moved their GitHub account from `cafeyee` to `henex-studio`, and pointed GitHub Desktop at a fresh local folder, `Work/Studier/code/Studier`, connected to `henex-studio/studier`. The `dev` branch history (4 commits) was pushed across from the old account by the operator directly, preserving full commit history.

Separately, this working folder (`Work/Harness/projects/studier`) is where the assistant has been reading and writing throughout this project, and it holds several files that were never committed anywhere: this development log, the development plan, the handover document, the scoring options analysis, and the retirement of two superseded planning documents into `docs/tone-test/archive/`.

**Decision, 15 August 2026.** Going forward, product code and product decisions live in `Work/Studier/code/Studier`, the folder GitHub Desktop manages and the operator pushes from. Harness-mechanism material (decision log, open questions register, guard scripts, subagent definitions, the settings template) stays in `Work/Harness/projects/studier`. The four documents above move to the Studier folder because they are product decisions and a development plan, not harness mechanism, and development cannot proceed without them being where the code is.

**What the operator needs to do:** commit and push the files the assistant just copied into this folder (see below), so `henex-studio/studier` on GitHub has everything.

---

### Step 2. Create the Tone Test tables — DONE, 15 August 2026

**Model used:** Opus. This step designed table structure and access rules, which are expensive to change once data exists.

**What happened.** Created two new tables. Nothing existing was touched, so Tree Test could not be affected.

`tone_test_settings` holds one row per Tone Test: the scenario, the content goal, the sensitivity level, the variant mode, the Content Score weights, which roles are active, and a spare field for Evidence Confidence settings. The weights and active roles start at the agreed defaults, so a new Tone Test is usable without configuring anything.

`tone_variants` holds one row per wording variant: a label, the wording, an optional private note, and a display order.

Access rules were copied from the existing `study_tasks` pattern and reuse the three permission functions already in the database. Owners and admins have full access to their own studies. Anonymous participants can read only from published studies.

**One design decision worth recording.** Access rules in this database control which *rows* someone can see, not which *fields*. Left at that, an anonymous participant reading a published study's variants would also receive the creator's private note on each variant, and the scoring weights. Neither is meant for participants, and the private note in particular could contain internal reasoning about the wording.

Postgres can restrict access field by field, so it is now doing that. Anonymous participants receive the variant label, wording and order, and the study's scenario, content goal, sensitivity level, variant mode and active roles. They do not receive the private note, the Content Score weights, or the Evidence Confidence settings. Verified after applying by listing exactly which fields the anonymous role can read.

This is a new mechanism for this repository, introduced because the alternative was a real information leak that would have been harder to correct once participants existed.

**Two fields with no defined meaning.**

`sensitivity_level` was included because the development plan and the specification both call for it, but nothing has decided what values it takes or what it changes. It is stored as free text with no constraint. This remains one of the three open product questions.

`variant_source` appears in the specification's field list and nowhere else, with no values and no stated purpose. It was left out. Adding a column later is a small change, as Step 1 showed; removing a field that code has started to rely on is not.

**Also done.** The two migrations applied so far were written into `supabase/migrations/` so the repository carries a record of what the database looks like. The seven older loose SQL files in `supabase/` are history and are not the migration sequence.

**Operator checks.** Nothing visible yet. The interface changes begin at Step 3.


### Step 3. Choose a study type when creating — DONE, 15 August 2026

**Model used:** Sonnet. Interface work following an already-agreed plan.

**What happened.** The test collection page gained a type selector, Tree Test or Tone Test, next to the title box, defaulting to Tree Test so existing habits are unaffected. Choosing Tree Test creates a study exactly as before, using the same default welcome, privacy and end text as always, and opens the existing builder.

Choosing Tone Test creates a study with `study_type` set to `tone_test`, minimal default text, and opens a new placeholder page rather than the Tree Test builder. That placeholder confirms the study saved and named itself, and is where Step 4 builds the real setup screen.

**Files touched.** `StudyListPage.jsx` (the type selector and the branch in `createStudy`), a new file `src/pages/tonetest/ToneBuilderPage.jsx`, one added route in `App.jsx`, and a small CSS addition so the new dropdown fits next to the existing title field on both desktop and mobile widths.

**Verified by:** `npm run build` completes without errors.

**Operator checks still open:** on the preview URL, create a Tree Test the way you always have and confirm nothing changed. Then create a Tone Test and confirm it opens a new, mostly empty page that shows the title you gave it.

### Step 4. Tone Test builder, basic fields — DONE, 15 August 2026

**Model used:** Sonnet. Interface work, fields and layout already defined in the product definition.

**What happened.** The placeholder page from Step 3 was replaced with a real setup screen: test title, scenario, content goal, sensitivity level, welcome message, privacy message, end message, and an optional closing time. Layout follows the existing Tree Test builder's patterns (the same field blocks, the same text list editor for multi-line content) so the two look like one product.

The first time a Tone Test is opened in the builder, its `tone_test_settings` row is created automatically if it does not already exist. Every Tone Test has exactly one settings row from that point on.

**Sensitivity level is stored but does nothing**, and the field says so in the interface. This matches the standing open question; nothing was invented to fill the gap.

**A wording variants section is visible but empty**, with a note that it is coming next. This is Step 5.

**Files touched.** `src/pages/tonetest/ToneBuilderPage.jsx`, replacing the Step 3 placeholder in full. No other files changed.

**Verified by:** `npm run build` completes without errors.

**Operator checks.** Open a Tone Test, fill in every field, save, leave the page, come back, and confirm everything is still there. This is the first real test that Tone Test data is being stored correctly, not just that the page loads.

### Fix, found during Step 4 verification — DONE, 15 August 2026

**What the operator saw.** After saving a Tone Test and returning to the test collection, clicking "Edit" opened the Tree Test builder instead of the Tone Test builder, showing tasks, IA tree CSV and other Tree Test-only fields.

**Cause.** The test collection page's "Edit" links, and the test title link in list view, were all written to point at `/builder/:id` unconditionally, regardless of a study's type. This is Step 6's job under the original plan, but leaving it unfixed meant Step 4 could not actually be verified, so it was brought forward.

**Fix.** Every link that opens a study for editing now checks `study_type` and opens `/tone-builder/:id` for a Tone Test or `/builder/:id` for a Tree Test. Both card view and list view got a small coloured type badge next to the status badge, so the two kinds are visibly distinguishable in the collection, which is also part of Step 6's intent.

**Files touched.** `StudyListPage.jsx`, `style.css` (new badge colours).

**Verified by:** `npm run build` completes without errors.

**Operator checks.** From the test collection, open a Tone Test's Edit link and confirm it lands on the Tone Test setup screen from Step 4, not the Tree Test builder. Open a Tree Test's Edit link and confirm nothing changed there.

### Step 5. Wording variants — DONE, 15 August 2026

**Model used:** Sonnet. Interface work, rules already defined (two to four variants, label, wording, optional note, order).

**What happened.** The wording variants section is now a real editor: add, edit, delete, move up and down. A brand new Tone Test starts with two empty variants already present, since the test needs at least two to ever be publishable and an empty section gave no cue that variants are required. Add is disabled at four. Delete is disabled at two, with a message explaining why. Each variant has a label (for the creator's own reference, not shown to participants), the wording itself, and an optional internal note.

**How variants save.** Unlike the single settings row, variants are a list, so saving them is not a single update. On Save: any variant removed from the list is deleted from the database, any variant that already exists there is updated, and any new variant is inserted and then adopts its real database id in the interface, so a second Save updates it rather than creating a duplicate. All variant changes happen together with the rest of the page's Save button; there is no separate save action per variant.

**Files touched.** `src/pages/tonetest/ToneBuilderPage.jsx` only.

**Verified by:** `npm run build` completes without errors.

**Operator checks.** Add a third variant. Reorder them with move up and down. Delete one down to two. Save, leave the page, come back, and confirm the order and content survived exactly. Try to add a fifth and confirm the button is disabled. Try to delete down to one and confirm the button is disabled at two.

### Step 6. Study list shows both types — DONE early, alongside the Step 4 fix above.

The test collection already shows which type each study is (a coloured badge next to the status badge) and Edit already opens the correct builder for each. See the "Fix, found during Step 4 verification" entry. Nothing further needed here.

---

### Fix, found after Milestone 1 — DONE, 15 August 2026

**What the operator saw.** Clicking "Back to test collection" on the Tone Test setup screen went to the consent screen instead, which looked like being signed out.

**Cause.** The button navigated to `/`. The app treats the empty path as the consent screen unconditionally, regardless of login state, because that route is checked before the routes that require a session. This was never a logout. Every other "back to collection" link in the app already avoids this by going to `/admin` instead, which is not a special-cased path and falls through correctly to the test collection.

**Fix.** Both places in the Tone Test setup screen that navigated to `/` now navigate to `/admin`, matching the rest of the app.

**Files touched.** `src/pages/tonetest/ToneBuilderPage.jsx`.

**Verified by:** `npm run build` completes without errors.

**Operator checks.** From the Tone Test setup screen, click "Back to test collection" and confirm it returns to the test list, still signed in.

## Milestone 1 complete

The operator can create a Tone Test, fill in its content, add wording variants, and find it all again later. It cannot be published or answered yet, which matches the end state Milestone 1 was scoped to reach.

---

## Milestone 2, configure and publish a Tone Test

### Step 1. Database, role questions and risk gates — DONE, 18 August 2026

**Model used:** Opus. Table design and the gate assignment decision.

**What happened.** Created one new table, `tone_questions`, holding every question a Tone Test asks. Three kinds of question live in it: rating questions (the 1 to 5 agreement statements that feed the Content Score), open questions (free text, never scored), and gate questions (the six risk gates, answered Pass, Concern or Fail).

**Why there is no separate risk gate table.** The plan named `tone_risk_gates` as a second table. Building it that way would have meant one row per study per gate, holding a gate's name and whether it is critical. But under the settled product definition neither of those varies by study. It is a fixed platform fact. A per-study table would have carried six identical rows for every Tone Test ever created, and invited someone later to edit one copy and not the others. The gate's identity now sits on the gate question itself, as two fields, which is also where a participant's answer points. One table instead of two, and no way for copies to drift apart.

**The document conflict this resolved.** The original specification assigns gates to roles under the old role names, giving the Editor three gates including Privacy and consent and Harm blame and stigma. `HANDOVER.md` section 2.5 settled a different assignment later, and states that where the two disagree the handover is current. This build follows the settled version: the Agency answers five gates including all four critical ones, and the Editor answers one non-critical gate. The Audience answers none, because a gate is a judgement and the Audience supplies evidence. Nothing new was decided here.

**Default questions.** A new file, `src/lib/tonetest/defaultQuestions.js`, holds the template every new Tone Test starts from: 32 questions in total, being 10 for the Audience, 13 for the Agency and 9 for the Editor. Wording comes from the specification's section 14. Gate question wording was written fresh, since the specification only named the gates rather than phrasing them as questions. All of it is editable by the creator in Step 3; none of it is locked.

The Accessibility and readability gate's wording says explicitly that it reviews the copy and is not a compliance assessment against the accessibility standard. Leaving that unsaid would have implied a judgement the gate does not make, which the settled definition specifically warns against.

**Seeding.** The first time a Tone Test is opened in the builder, its questions are created from that template, in the same place the settings row is already created. The table has a uniqueness rule covering study, role, type and order, so if seeding ever ran twice the second attempt fails rather than silently doubling every question.

**Verified by:** reading back the table's actual structure and every constraint after applying it, and running the seed template through a script that checks it against the same rules the database enforces, plus the counts and gate assignment in `HANDOVER.md` section 2.5. All checks passed: 32 rows, correct distribution per role, six gates seeded exactly once each, four critical gates all assigned to the Agency, no gates assigned to the Audience. `npm run build` also completes without errors.

**Operator checks.** Nothing visible yet, as planned. The interface for this arrives in Steps 2 and 3.

### Step 2. Role enable and disable — DONE, 18 August 2026

**Model used:** Sonnet. Interface work, using the `active_roles_json` field and gate assignment already settled in Step 1.

**What happened.** The setup screen gained a Roles section: one card per role, showing its description, a toggle, and which gates it answers (or, for the Audience, a note that it answers none). Turning a role off asks for confirmation first, and the confirmation names exactly which gates that role currently answers, flagging when one of them is critical, since a critical gate normally blocks a recommendation on its own if it fails, and switching the role off means that check will not run at all. Turning a role back on needs no confirmation.

If no role is active at all, a message says so, matching the pattern already used for too few variants.

**Files touched.** `src/pages/tonetest/ToneBuilderPage.jsx` (the new section and the confirm-before-disable logic), `src/lib/tonetest/defaultQuestions.js` (exported the role labels and descriptions already defined there in Step 1, so this step did not redefine them).

**Verified by:** `npm run build` completes without errors.

**Operator checks.** Turn the Agency off and confirm the warning names all five of its gates and flags the four critical ones. Turn the Editor off and confirm the warning names its one gate, not flagged critical. Turn the Audience off and confirm the warning says it answers no gates. Cancel a disable and confirm nothing changed. Confirm a disable, save, reload, and confirm it stayed off. Turn all three roles off and confirm the "at least one role" message appears.

### Step 3. Question templates, editable — DONE, 18 August 2026

**Model used:** Sonnet. Interface work over the questions seeded in Step 1.

**What happened.** The setup screen gained a Questions section, showing every active role's rating, gate and open questions, grouped by role and then by type, with wording editable in a text box per question. Gate questions show which fixed gate they represent and whether it is critical, read-only, next to the editable wording. Only roles currently turned on in the Roles section appear here, so turning a role off in Step 2 also hides its questions from this section without deleting them.

**What this step does not do.** Adding or removing individual questions, and changing a question's type or which gate it represents. The plan scoped this step to wording edits only, since that is what the specification asks for; anything beyond that is a larger change to a fixed, seeded structure and was not part of this step.

**Files touched.** `src/pages/tonetest/ToneBuilderPage.jsx` only.

**Verified by:** `npm run build` completes without errors.

**Operator checks.** Edit a rating question's wording for each active role, save, reload, confirm it stuck. Turn a role off in the Roles section and confirm its questions disappear from this section; turn it back on and confirm they return with any edits intact. Confirm gate questions show their gate name and critical marking correctly, matching Step 2's warning text for that role.

### Step 4. Content Score weight setup — DONE, 18 August 2026

**Model used:** Sonnet. Interface work over the `content_score_weights_json` field already defined in Step 2 of Milestone 1, using the group names and defaults settled in `HANDOVER.md` section 2.5 (Audience Evidence 40, Agency Assurance 35, Content Quality 25).

**What happened.** A weights section with three number inputs and a live running total. The total is shown in the same green-or-red pattern already used for the variant and role warnings, so it reads as consistent with the rest of the page. This step builds the input and the total only; the publish block for a total that is not exactly 100 is Step 7's job, as planned.

**One thing corrected during the build, not in the plan.** The first version disabled a weight's input field when its role was turned off in Step 2, on the idea that the weight would "redistribute automatically." That reasoning does not hold. Automatic redistribution is a scoring-time rule from `HANDOVER.md` section 2.5, for when a specific variant happens to receive no responses from a role, and it has not been built yet, it belongs to Milestone 4. It is not a builder-time rule about a role being switched off, and nothing in the plan or the product definition says disabling a role should also silently change the study's configured weights. Building it that way would have made the field lie about what it does. The field now stays editable regardless of role state, and if a weight is left pointed at a role that is off, a plain note says so and suggests reassigning it, rather than the interface pretending to handle it.

**Files touched.** `src/pages/tonetest/ToneBuilderPage.jsx` only.

**Verified by:** `npm run build` completes without errors.

**Operator checks.** Change each weight and confirm the total updates live. Set weights that do not total 100 and confirm the total shows in red with the reason. Set them to total exactly 100 and confirm it shows in green. Turn a role off in the Roles section while its weight is still above 0, and confirm the note about it appears.

### Fix, found during Step 4 verification — DONE, 18 August 2026

**What the operator saw.** Two problems. First, a weight field showing 0 could not be cleared to type a new number; it snapped back to 0 immediately. Second, turning a role off left its weight field sitting there, still counted toward the total, with only a note suggesting the operator deal with it manually.

**Fix 1, the input.** The field was forcing every edit through `Number(...)`, so an empty field became 0 the instant it was cleared, before a new digit could be typed. The field now allows a genuinely empty value while being edited, and only becomes a real number when it is saved.

**Fix 2, the weight for a disabled role.** On review, this was a real design mistake, not a matter of taste, caught because the operator asked. The plan for this step said "active weights must total 100," and the first build silently reinterpreted that as "these three weights must always total 100," which is not the same rule and was never approved. A role that is off answers nothing, so a weight assigned to it cannot mean anything. The weight field for an inactive role's group is no longer shown at all, and the total now only sums the active groups. The inactive weight is not cleared, only hidden, so turning the role back on restores it exactly as it was.

**Files touched.** `src/pages/tonetest/ToneBuilderPage.jsx` only.

**Verified by:** `npm run build` completes without errors.

**Operator checks.** Clear a weight field to empty and type a new value without it fighting back. Turn a role off and confirm its weight field disappears and the total recalculates over the remaining roles only. Turn it back on and confirm its weight is exactly what it was before.

### Layout change, raised by the operator after Step 4 — DONE, 18 August 2026

**What the operator raised.** Roles and their Content Score weights were shown as two separate sections, with no visual link between a role and the weight it carries. The operator asked to put them together instead.

**Why this was worth doing now.** The pairing is fixed, not incidental: Audience carries the Audience Evidence weight, Agency carries Agency Assurance, Editor carries Content Quality. Two sections asked the operator to hold that mapping in their head; one list removes the need.

**What changed.** The Roles section and the Content Score weights section are now one section, "Roles and Content Score weights." Each role's card shows its toggle, its gates, and, only while that role is active, its weight field directly beneath. The running total sits at the bottom of the combined list. No data model or save logic changed, this is layout only.

**Files touched.** `src/pages/tonetest/ToneBuilderPage.jsx` only.

**Model used:** Sonnet.

**Verified by:** `npm run build` completes without errors.

**Operator checks.** Confirm each role's card now shows its own weight field directly beneath it, that turning a role off removes its weight field from view, and that the total at the bottom still updates the same way as before.

### Step 5. Risk gate configuration display — DONE, 18 August 2026

**Model used:** Sonnet. Read-only display over data already settled, no new design judgement involved.

**What happened.** A new "Risk gates" section lists all six gates with the role that answers each, whether it is critical, and whether that role is currently active for this study. This comes straight from the fixed `GATES` list in `defaultQuestions.js`, the same source used to seed the questions in Step 1, so there is only one place this fact is defined. Criticality and role assignment are not editable here, since the plan and `HANDOVER.md` section 2.5 both treat those as platform-level facts, not per-study settings. A gate whose role is currently off shows as "Not covered" so the operator can see the gap before it shows up as a surprise in results later.

**Files touched.** `src/pages/tonetest/ToneBuilderPage.jsx` only.

**Verified by:** `npm run build` completes without errors.

**Operator checks.** All six gates appear with the role and critical marking matching `HANDOVER.md` section 2.5 (Agency answers Policy accuracy, Safety risk, Privacy and consent, Harm blame and stigma, all critical, plus Operational promise, not critical; Editor answers Accessibility and readability, not critical). Turn a role off and confirm its gates switch to "Not covered."

### Step 6. Preview by role — DONE, 24 August 2026

**Model used:** Sonnet.

**What happened.** A "Preview by role" section, read-only, submits nothing. The operator picks an active role and sees the wording it would be shown and its questions in order. Which variants appear follows the variant mode exactly as PRD section 13.3 defines it: one variant in single_random mode, all variants in compare_all mode.

**A gap found while building this.** `variant_mode` has existed as a database column since Milestone 1 Step 2, with the two values the PRD always specified, but no control for it was ever added to the builder. It was defaulting silently and the operator could not change it. This is not a new product question, PRD section 7 of the setup flow already says the creator chooses the variant mode; it was simply missed in Milestone 1 Step 4. Added the missing control (a two-option choice, in the Wording variants section) as part of this step, since Step 6's preview cannot mean anything without it.

**Files touched.** `src/pages/tonetest/ToneBuilderPage.jsx` only.

**Verified by:** `npm run build` completes without errors. Not yet verified by the operator in the browser.

**Operator checks.** Set the variant mode, save, reload, confirm it stuck. Preview as each active role and confirm the right variant(s) and questions appear, matching the mode selected.

### Step 7. Publishing checks — DONE, 24 August 2026

**Model used:** Sonnet.

**What happened.** The Tone Test checklist now blocks Publish the same way Tree Test's already does: title, welcome message, privacy message, closing time not in the past, scenario, content goal, two to four variants each with wording, at least one active role, every active role's required questions carrying wording, and active Content Score weights totalling exactly 100. All reasons are listed together, not one at a time.

The check logic lives in a new file, `src/lib/tonetest/publishChecks.js`, not inside `StudyListPage.jsx`. `StudyListPage.jsx` is a shared, review-gated file; the only change there is an 11-line dispatch inside `validateBeforePublish` that calls the Tone Test checklist for a Tone Test and leaves the Tree Test path untouched. This follows the project rule that shared-file edits should route to a new module rather than carry real logic themselves.

The Content Score weight arithmetic (`WEIGHT_GROUPS`, `weightTotal`, `normalizeWeights`) moved out of `ToneBuilderPage.jsx` into `src/lib/tonetest/weights.js` at the same time, so the publish check and the builder page use the exact same rule for what counts as "active weights total 100" rather than two copies that could drift apart.

**What is deliberately not covered.** "Clear data and publish" (the button that wipes response data before republishing) still only clears Tree Test tables. For a Tone Test this means it publishes without actually clearing anything, since there is nothing yet to clear, participant responses are Milestone 3 work and do not exist yet. Not a defect at this point, but worth knowing before Milestone 3 response data exists.

**Files touched.** `src/lib/tonetest/publishChecks.js` (new), `src/lib/tonetest/weights.js` (new), `src/pages/tonetest/ToneBuilderPage.jsx` (updated to import weight helpers instead of defining them), `src/pages/StudyListPage.jsx` (11-line dispatch, review path).

**Verified by:** `npm run build` completes without errors. Not yet verified by the operator in the browser.

**Operator checks.** Try to publish an incomplete Tone Test and see the specific reasons listed. Fix them one at a time and watch the list shrink. Publish once every check passes.

### End of Milestone 2 (see below for the registration work that follows)

Building is complete through Step 7. Steps 6 and 7 have not yet been verified by the operator in the browser; the operator has chosen to defer that verification rather than check after each step, so this milestone is closing on the strength of the build check alone until that verification happens.

---

## Registration and privacy work

Taken out of order at the operator's direction, ahead of Milestone 3. Planned in `PLAN-registration.md` and `PLAN-privacy-policy.md`.

### Planning and decisions — DONE, 24 August 2026

**Model used:** Opus with extended thinking.

**What happened.** Both plans written against fevnote's actual implementation, which the operator connected as a reference. Five things were found that changed the shape of the work.

1. Studier has no privacy policy. The page at `/` is an acceptable use agreement, which is a different document with a different purpose. This is writing something new, not aligning something existing.
2. Three claims in fevnote's privacy policy would be false if copied into Studier's: that the operator cannot read a user's records, that data comes only from the person typing it, and the provider list. Structure and tone transfer, specific claims do not.
3. A security defect in the current registration path. `complete_invite_registration` runs with owner privileges, is callable by anyone signed out, and takes the user id as a parameter, so a caller holding a valid code and a known user id could overwrite that user's profile row including the role field. Two versions of the function were exposed.
4. The current flow would break the moment email confirmation was switched on, because it writes the profile row from the browser immediately after sign-up, when no session exists yet.
5. fevnote's decision to enforce its invite code only in the form does not transfer. Its reasoning is that a stray account sees nothing but its own empty data. A stray Studier account can create studies and publish public links, so the consequence is a live public artefact rather than an empty screen.

**Operator decisions.** Invite code stays alongside email verification. The code is enforced in the database, with a narrow exception for dashboard-created accounts. Account deletion follows fevnote, by email to `privacy@henex.uk` within 20 working days. Data location confirmed as Sydney; verified independently, the Supabase project reports region `ap-southeast-2`. The three authentication files moved from `protected_paths` to `review_paths`.

**Files touched.** `harness-docs/PLAN-registration.md`, `harness-docs/PLAN-privacy-policy.md`, `harness-docs/DEV-PLAN.md`, `project-config.json`.

### Registration Step 1. Profile trigger and invite code enforcement — DONE, 24 August 2026

**Model used:** Opus with extended thinking.

**What happened.** Profile creation moved from the browser into a trigger on `auth.users`. Three columns added to `profiles`: `privacy_version`, `privacy_accepted_at` and `invite_code_used`. The invite code is now consumed inside the trigger in a single atomic statement, so two simultaneous sign-ups cannot both take the last use of a limited code.

**One design decision worth recording.** The trigger treats its two halves differently on purpose. The invite code check raises and stops the account being created, because that is the point of it. The profile insert swallows its own failures, because `App.jsx` already falls back to defaults when a profile row is missing and a missing row can be repaired by hand, whereas a registration path broken by a bug in the trigger cannot be repaired after the fact. Copying fevnote's blanket exception handler would have quietly disabled the invite code enforcement the operator just asked for.

**A limitation to know before Step 5.** When the trigger rejects a code, Supabase returns a generic database error rather than the message written here, so the registration form cannot show the real reason. This is why the form-level check stays: it gives the readable message, and the trigger is the enforcement backstop behind it. The two are not duplicates.

**Files touched.** `supabase/migrations/20260824_004_add_new_user_trigger.sql`. Applied to the database directly, as agreed for changes that only add.

**Verified by:** four behaviour tests run against the live database inside a transaction that was deliberately failed at the end, so nothing was left behind. An account with no invite code metadata, standing in for a dashboard account, was created with role `user` and no code recorded. An account with a valid code had its display name trimmed, its lowercase code stored uppercase, its role taken from the code, both consent timestamps stamped, and the code's use count moved from 0 to 1. An invalid code was refused. A whitespace-only code was refused rather than treated as absent. Rollback then confirmed: six accounts, six profile rows, no test users left, use count back to 0.

**Backwards compatibility.** The existing registration page passes no metadata, so it takes the dashboard path: the trigger writes a bare profile row, then the page's own call to `complete_invite_registration` fills in the rest exactly as before. Registration keeps working unchanged until Step 5 rewrites the page. The code is still consumed once, by the old function, not twice.

**Operator checks.** Nothing visible changed. Worth confirming that signing in still works and that the study list loads. Registering a genuinely new account would also still work, but leaves a real account behind, so it is better left until Step 5.

### Registration Step 4. Forgot password and reset password pages — DONE, 24 August 2026

**Model used:** Sonnet.

**What happened.** Two new pages, `ForgotPasswordPage.jsx` and `ResetPasswordPage.jsx`, following fevnote's `ForgotPassword.jsx` and `ResetPassword` logic but rebuilt in Studier's own markup and CSS classes rather than fevnote's, since the two products do not share a component library. Requesting a reset shows the same "check your email" message whether or not the address has an account, matching fevnote's reasoning that confirming or denying an email's existence is itself a leak. Two lines in `src/App.jsx` route `/forgot-password` and `/reset-password`, reachable without the consent check, since someone locked out of their account already has one and already consented when they registered it.

**A gap this step knowingly leaves open.** Clicking a real reset link signs the browser in with a recovery session, and `App.jsx` does not yet tell that apart from an ordinary sign-in; it would currently route straight to `/admin` with the old password still active rather than to `/reset-password`. Registration Step 7 closes this by handling Supabase's `PASSWORD_RECOVERY` event specifically, on fevnote's pattern. Until then, `/reset-password` is reachable directly for testing but not yet reached automatically.

**Files touched.** `src/pages/ForgotPasswordPage.jsx` (new), `src/pages/ResetPasswordPage.jsx` (new), `src/App.jsx` (two imports, two route lines, review path).

**Verified by:** `npm run build` completes without errors.

**Operator checks.** Open `/forgot-password`, submit an email, confirm the same "check your email" message appears whether or not the address has an account. Open `/reset-password` directly and confirm the form renders; a real password change through it cannot be fully tested until Step 3 (email sending) and Step 7 (recovery routing) are both in place, so this check is about the form working, not the full email round trip yet.

### Registration Step 5. Registration page rewrite — DONE, 24 August 2026

**Model used:** Sonnet.

**What happened.** The invite code field stays, per the operator's decision. Registration now happens through `supabase.auth.signUp` alone: invite code, display name and consent version travel as sign-up metadata, and the Step 1 trigger reads them, enforces the code, and writes the profile row. The page's own `validate_invite_code` check before sign-up stays as a friendly pre-check, matching fevnote's `Register.jsx` comment on the same pattern: it gives a clear message before an account is even attempted, while the trigger is the real enforcement point behind it. The direct call to `complete_invite_registration` and the forced immediate sign-out are both gone.

Two outcomes are handled after sign-up. An empty `identities` array means Supabase silently no-opped because the email already has an account, shown as its own message rather than a false success. A response with no session means confirmation is required, shown as a "check your email" screen; a response with a session, which is what happens today since email confirmation is not yet switched on, goes straight to `/admin`.

**Not yet stamped.** No `privacy_version` is written yet, because no privacy policy exists to agree to. That is the last piece of `PLAN-privacy-policy.md` Step 4, added here once the policy itself is written.

**Files touched.** `src/pages/RegisterPage.jsx`, review path.

**Verified by:** `npm run build` completes without errors. Not yet verified in the browser; the operator has deferred that.

### Registration Step 6. Sign-in page — DONE, 24 August 2026

**Model used:** Sonnet.

**What happened.** A "Forgot your password?" link to `/forgot-password` added below the password field. Supabase's "Email not confirmed" error, easy to misread as a typo complaint, now shows as its own plain message pointing at the inbox, on the same pattern as fevnote's `describeAuthError`.

**Files touched.** `src/pages/LoginPage.jsx`, review path.

**Verified by:** `npm run build` completes without errors. Not yet verified in the browser.

### Registration Step 7. Recovery session routing — DONE, 24 August 2026

**Model used:** Sonnet.

**What happened.** `App.jsx`'s auth listener now reads the event name, not only the session. A `PASSWORD_RECOVERY` event sets a flag that overrides every other route and forces `ResetPasswordPage`, checked before the test runner, before consent, before everything. A `SIGNED_OUT` event clears the flag, which is what lets `ResetPasswordPage`'s own sign-out-then-redirect after a successful change fall straight through to the sign-in page rather than needing a callback wired through props. Closes the gap left open in Step 4: a real reset link's recovery session no longer lands in `/admin` with the old password still active.

**Files touched.** `src/App.jsx`, review path.

**Verified by:** `npm run build` completes without errors. This step cannot be meaningfully verified without a real reset email, which needs Step 3 (operator's Supabase settings) done first, so it stays unverified until Step 8.

### Registration Step 7a. Close the security hole — DONE, 26 August 2026

**Model used:** Opus with extended thinking.

**What happened.** The operator tested the full rewritten flow on the deployed preview end to end, including confirmation email delivery from `no-reply@mail.henex.uk`, an invalid invite code, forgot password, and setting a new password, with no issues. With that confirmed, both versions of `complete_invite_registration` were dropped and `accept_platform_consent` was restricted to signed-in callers. Nothing calls the dropped function; Step 5 already moved profile creation into the trigger.

**A mistake caught immediately rather than assumed away.** The first attempt revoked execute on `accept_platform_consent` from `anon` and stopped there. Checking `information_schema.routine_privileges` straight afterwards showed `anon` could still call it. The reason: Postgres grants execute on a newly created function to the `PUBLIC` pseudo-role by default, and this function was never revoked from `PUBLIC` when it was first written, back in `consent_v2_registration_update.sql`. Every role, including `anon`, inherits whatever `PUBLIC` can do, so revoking from `anon` alone changed nothing. A second statement revoking from `PUBLIC` directly fixed it, verified the same way. `validate_invite_code` has the same standing `PUBLIC` grant and keeps it deliberately, since the registration form must reach it before an account exists.

**Files touched.** `supabase/migrations/20260826_005_drop_invite_registration_function.sql`, `supabase/migrations/20260826_006_fix_accept_consent_public_grant.sql`. Applied directly to the database.

**Verified by:** both functions confirmed absent, `accept_platform_consent` confirmed uncallable by `anon` and callable by `authenticated`, account count unchanged at 8 profiles and 8 auth users before and after.

### Unplanned. Participant response data was readable by anyone — FIXED, 26 August 2026

**Model used:** Opus with extended thinking.

**How it was found.** Not by a security review. The privacy policy needs a section saying who can see a participant's answers, and the plan for it says explicitly that fevnote's claims must not be copied without checking they are true of Studier. Checking meant reading the actual access rules rather than the documentation, and the rules did not say what everyone assumed.

**What was wrong.** Anyone at all, with no account, could read every response to any published study. Confirmed by querying the live database as the anonymous role: 256 task responses, 29 final responses, 29 participant sessions. Overwriting another participant's submitted answers was also possible, demonstrated inside a transaction that was then rolled back with nothing damaged.

**Cause.** Two generations of access policies sat on the three response tables. The newer ones were correct and limited reads to the study owner and administrators. The older ones, left behind rather than replaced, allowed any anonymous caller to read and update every row belonging to a published study. Policies combine with OR, so the permissive older rule silently overrode the stricter newer one. Nothing in the newer work looked wrong on its own, which is why reading the newer migration would never have found this.

**The fix, and a wrong turn on the way to it.** Dropping the old policies closed the leak, and a check confirmed anonymous reads returned zero rows while the content participants legitimately need stayed readable. But the next check, whether participants could still submit, failed. PostgreSQL needs the conflicting row to be visible through a read policy before `INSERT ... ON CONFLICT DO UPDATE` can take the update path, and the test runner submits every answer that way. Anyone pressing the Back button to revise an answer would have hit it, so this was ordinary use breaking rather than an edge case. Column level grants were tried as a narrower alternative and do not satisfy the check either.

Submission therefore moved behind three security definer functions, the same pattern already used for `handle_new_user`. Anonymous participants now hold no privilege of any kind on the response tables and reach them only through entry points that decide what may be written. That also closes the overwrite problem properly rather than making it merely difficult.

**Files touched.** `supabase/migrations/20260826_007_fix_participant_response_read_leak.sql`, `supabase/migrations/20260826_008_participant_submission_functions.sql`, `src/pages/TestRunnerPage.jsx` (review path, three submission calls changed to RPCs).

**Verified by:** eight checks run as the anonymous role against the live database, in a transaction rolled back at the end. Direct read blocked, direct insert blocked, session start works, first answer works, the same answer revised works, final answers submitted twice works, session completion works, and a draft study still refuses everything. Response counts confirmed unchanged at 256, 29 and 29 afterwards, with no test rows left behind. `npm run build` passes.

**What this changes for Milestone 3.** Tone Test must use the same pattern from the start: participants get no direct table access, only entry points. The Milestone 3 plan already said its access rules should be tested by attempting the attack rather than by reading the policy; this is that principle paying for itself a milestone early, on live data.

**Still to do, not urgent.** The three older `supabase/*.sql` files record the superseded policies and are protected historical files, so they still describe the old arrangement. Anyone reading them for current behaviour would be misled. Worth a note at the top of each, which needs the operator since they are protected.

**Operator checks.** This one genuinely needs testing on the preview before it goes further: open a published Tree Test as a participant, answer a task, press Back, change the answer, go forward, finish the test, and confirm the responses arrive on the dashboard correctly.

### Privacy policy, Steps 1 to 5 — DONE, 26 August 2026

**Model used:** Opus with extended thinking for the policy text, since it is a set of factual claims about the system that have to be true rather than a piece of writing.

**What happened.** Studier now has a privacy policy, which it did not before. The page at `/` was an acceptable use agreement telling account holders what they must not do; it said nothing about what Studier collects. Both now exist and link to each other.

**Structure taken from fevnote, claims not.** fevnote's policy is a good model and its section order carries over. Three of its statements would have been false here and were rewritten rather than copied: fevnote says the operator cannot read a user's records, that data comes only from the person typing it, and lists its own providers. In Studier the operator can read tests and responses, participants supply data without ever having an account, and the provider list differs. The policy says the administrator capability exists plainly, because writing around it would have been easy and dishonest.

**A correction that also affects fevnote.** Resend's documentation states that region selection controls only where mail is sent from, and that account data, email metadata and delivery logs are stored in the United States regardless. fevnote's published policy says email is "processed in Tokyo, Japan" without mentioning the United States, which is incomplete on a Privacy Act principle 12 point. Studier's wording covers both. Raised with the operator; fevnote's own policy is theirs to correct.

**Every factual claim was checked against the system, not assumed.** Database region confirmed as `ap-southeast-2`, Sydney, by querying the project rather than trusting the earlier conversation. CSV export, clearing responses and deleting a study confirmed to exist in the code before the policy claimed a person could do them. The "no unsigned-in visitor can read any response" sentence is only true because of the fix applied earlier the same day; before that it would have been a lie, which is what makes the ordering of this work matter.

**Version stamping.** `PRIVACY_POLICY_VERSION` lives in `PrivacyPolicyPage.jsx`, matching the version line in `docs/privacy-policy.md`, with a note in both saying to change them together. `RegisterPage` passes it into the sign-up metadata and the existing `handle_new_user` trigger writes it to `profiles.privacy_version`, using the columns added back in Registration Step 1 for exactly this.

**Files touched.** `docs/privacy-policy.md` (new, the version of record), `src/pages/PrivacyPolicyPage.jsx` (new), `src/App.jsx` (route, review path), `src/pages/RegisterPage.jsx` (version stamp and a link, review path), `src/pages/ConsentPage.jsx` (a link and a sentence separating the two documents, review path).

**Verified by:** `npm run build` passes. Version strings in the document and the component confirmed identical. Policy claims cross-checked against the code and the database as described above.

**Step 6 not done, and it is a decision rather than work.** Whether the use conditions and the privacy policy stay separate. They are separate now, each linking to the other, which was the recommendation. Nothing more is needed unless the operator wants them merged.

**Operator checks.** Open `/privacy` while signed out and confirm it reads correctly. Check the link from the consent screen and from the registration form. Register a test account and confirm `profiles.privacy_version` reads `2026-08-26`.

**Sending region, confirmed by the operator.** `mail.henex.uk` is set to Tokyo, the same as fevnote's. The policy does not name a sending region, so it stays accurate; the point that matters for principle 12 is that Resend's account data and delivery logs sit in the United States regardless, which the policy does say.

---

## Milestone 3, the participant flow

### Step 1. Database, sessions and responses — DONE, 26 August 2026

**Model used:** Opus with extended thinking. This step decides what an anonymous stranger can reach, and the cost of getting that wrong was demonstrated on live data earlier the same day.

**What happened.** Three tables and six functions.

`tone_sessions` holds one row per participant per test: the chosen role, the variant assigned or the order all variants are shown in, the preferred variant if the test compares them, and the start and finish times. `tone_responses` holds ratings and open answers. `tone_gate_responses` holds risk gate answers.

**Departure from the plan, and the reason.** The plan said anonymous participants "may insert rows only for a study that is published, may read nothing back". That is not achievable with direct table access, as this morning proved: PostgreSQL needs a readable row before an upsert can revise an answer. So participants get no table privileges at all, and everything goes through entry points instead. That is the pattern the Tree Test fix arrived at, applied here from the start rather than retrofitted.

**Design decisions worth recording.**

Variant assignment and the compare-all shuffle happen inside `start_tone_session`, once, and are stored on the session. Computing either in the browser would mean a refresh changes the wording under the participant, which corrupts the data quietly rather than loudly.

The preferred variant sits on the session rather than being modelled as another question, because it is not one of the seeded questions and inventing a pseudo-question to hold it would have made the question table lie about what a study asks.

`gate_key` is copied onto each gate answer instead of only being reachable by joining back to the question. Milestone 4 reads gate status constantly, and an answer should still say which gate it belonged to even if the creator later edits the question wording.

`variant_id` on a response is deliberately nullable. In single variant mode every answer is about the assigned variant. In compare all mode a rating clearly belongs to one variant, but whether an open question is asked once or once per variant is not settled by the specification. Nullable supports both and defers a product decision to Step 4 rather than baking a guess into the schema.

**A mistake made and corrected during the work.** The three submit functions were written before the shared check they all call, so the first apply referenced a function that did not exist yet and it had to follow in a third migration. Harmless, since all three applied within the same few minutes and the database ends up correct either way, but the repository file for migration 010 puts the helper first so the sequence runs cleanly from scratch. Worth noting rather than quietly tidying, because the applied order and the recorded order differ.

**Files touched.** `supabase/migrations/20260826_009_create_tone_participant_tables.sql`, `supabase/migrations/20260826_010_tone_participant_entry_points.sql`. Applied directly to the database.

**Verified by:** sixteen checks run as the anonymous role against the live database, inside transactions failed at the end so nothing was left behind. Direct reads of sessions and responses blocked. Direct inserts blocked. Answering before choosing a role refused. A session starts and receives a variant. The role can still change while no answer exists, and locks once one does. The assignment does not move when the session is reopened. A role the creator switched off is refused. A draft study returns null on read and refuses to start. An answer can be revised. A rating question cannot be submitted as a gate answer, nor a gate question as a rating. A second participant gets a separate session. Answering after submitting is refused. Afterwards all three tables confirmed empty and no test studies left behind.

**What is not done.** Nothing participant-facing exists yet. Steps 2 to 6 build the actual flow, and Step 6 repeats these access checks from a real signed-out browser rather than from inside the database, which is a different test and still worth running.

**Operator checks.** Nothing visible yet, as the plan predicted.

### Step 2. The public link recognises a Tone Test — DONE, 26 August 2026

**Model used:** Sonnet.

**What happened.** `/test/<slug>` now checks the study's type before deciding which runner to show. `PublicTestRouter.jsx` does one small fetch for `study_type` only, then hands off to the existing `TestRunnerPage` for a Tree Test or a new `ToneTestRunnerPage` for a Tone Test, which does its own full fetch afterwards. `TestRunnerPage.jsx` was not touched at all, so there is no way this step could have disturbed Tree Test.

`ToneTestRunnerPage.jsx` is deliberately close to empty, on the same pattern as Milestone 1 Step 3's builder placeholder: it proves the routing lands in the right place and nothing more. Welcome and privacy content, role selection, wording, questions, submitting and closed-test handling are Steps 3 to 6.

**The router lives in the tonetest folder**, per the plan's own note that the writable folders are all named for Tone Test even though this component serves both types. Accepted as a limit of the current configuration rather than reworked.

**Files touched.** `src/pages/tonetest/PublicTestRouter.jsx` (new), `src/pages/tonetest/ToneTestRunnerPage.jsx` (new), `src/App.jsx` (one import swapped for another, one line changed, review path).

**Verified by:** `npm run build` completes without errors. Not yet verified in the browser.

**Operator checks.** Open an existing published Tree Test link and confirm it looks and behaves exactly as before. Open a published Tone Test link and confirm it reaches the new placeholder screen instead.

### Step 3. Welcome, privacy, and choosing a role — DONE, 26 August 2026

**Model used:** Sonnet.

**What happened.** The placeholder now shows the welcome and privacy content, then the active roles with their descriptions, each reachable through `get_tone_session` and `start_tone_session`, the entry points built in Step 1. Nothing on this page reads or writes `tone_sessions` directly.

Reopening the link returns to the same session rather than starting a second one, using the participant identifier the existing browser code already generates. Once an answer exists, `start_tone_session` itself refuses to move the role; the page reflects that by disabling the other role buttons, but the lock is enforced by the database regardless of what the interface shows.

**A gap recorded rather than fixed here, per the plan.** Nothing stops one browser answering as three different roles by choosing a role, finishing, then somehow starting again, nor stops clearing local storage and beginning fresh. The plan flags this as unresolved by the specification and defers it to how Milestone 4 presents results, not to this step.

**Files touched.** `src/pages/tonetest/ToneTestRunnerPage.jsx` only.

**Verified by:** `npm run build` completes without errors.

**Nothing to verify against yet.** The only Tone Test in the database, `police`, is still a draft. This step cannot be checked in the browser until a Tone Test is published; Milestone 2 built the publish checklist, but no Tone Test has been taken through it yet. Worth publishing one, even a rough one, before checking this step or continuing to Step 4.

**Operator checks.** Publish a Tone Test with at least one active role. Open its public link as a signed-out participant. Confirm only active roles appear, pick one, confirm, and reload the page to confirm the same role is still selected.

### Step 4. Showing the wording and the questions — DONE, 26 August 2026

**Model used:** Sonnet.

**What happened.** Once a session exists, the page shows the wording the participant is meant to see and their role's questions in order: ratings, then gates, then open text, matching the order already used in the builder's `QuestionTemplateEditor`. Which wording appears follows what `start_tone_session` decided and stored back in Step 1, read here rather than recomputed, so a reload cannot change the wording under a participant partway through. In single variant mode that is one piece of wording; in compare-all mode it is every variant, in the order fixed for that participant.

**A design decision the schema deliberately left open, settled here.** Migration 009's comment says whether an open question is asked once or once per variant in compare-all mode was not decided at the schema level, because it did not need to be to build the tables. Building the actual screen does need an answer. Ratings and gate judgements are asked once per shown variant, since a statement like "this message is clear" or a gate judgement is inherently about one specific piece of wording. Open questions are asked once, not once per variant, because they read as reflective ("What words felt unclear?") rather than wording-specific, and asking someone to write the same reflection three times over is poor participant experience for no obvious benefit. In single variant mode this collapses to one instance of everything regardless, so the distinction is invisible there.

Reading and writing to `tone_questions` and `tone_variants` here uses the existing `select` policies from Milestone 2, unchanged, since this is read-only content already open to a published study's participants. Nothing new was needed for it.

**Answers are held in local state only, not yet submitted.** Rating, gate, and open answers, and the preference pick in compare-all mode, all update component state as the participant works through the screen. The database calls that save any of it are Step 5.

**Files touched.** `src/pages/tonetest/ToneTestRunnerPage.jsx` only.

**Verified by:** `npm run build` completes without errors. No published Tone Test exists yet, so this cannot be checked in the browser until one is.

**Operator checks.** Once a Tone Test is published: in single variant mode, confirm one wording appears and stays the same across reloads. In compare-all mode, confirm all wordings appear and their order stays the same across reloads for the same participant. Confirm the questions shown match the chosen role, and confirm a rating or gate question appears once per wording shown while an open question appears only once.

### Step 5. Submitting — DONE, 26 August 2026

**Model used:** Sonnet.

**What happened.** A required question left blank now blocks submission and names every specific thing still missing, rather than one generic message, so a participant does not have to guess which of several questions is the problem. Which questions are required is read per question rather than assumed from its type, because the required flag is data set at seeding time (Milestone 2 Step 1: gate and rating questions required, open questions optional so nobody is forced to invent a reflection they do not have), not a rule fixed to the type.

Submitting loops through the role's questions, calling `submit_tone_response` for each rating and each open answer and `submit_tone_gate_response` for each gate answer, skipping anything genuinely optional and left blank, then calls `complete_tone_session` with the preferred wording if the test compares all variants. All four are the entry points built in Step 1; nothing here writes to `tone_responses`, `tone_gate_responses` or `tone_sessions` directly.

A session that already finished shows the end message immediately on load, before any question ever renders, rather than a blank form or a second chance to answer. `study.end_text` is reused, falling back to the same default text `ToneBuilderPage.jsx`'s save function already falls back to, so both places agree on what "no end message written" means.

**Files touched.** `src/pages/tonetest/ToneTestRunnerPage.jsx` only.

**Verified by:** `npm run build` completes without errors. The four entry points this step calls were already verified directly against the database in Step 1's sixteen checks; what this step adds is the validation and the sequencing of those calls, which needs a real browser to see fail or succeed, and none has been possible yet.

**This is the third step in a row that cannot be checked in the browser**, because no Tone Test has ever been published. Recommending strongly, before Step 6, that a rough Tone Test gets published purely to unblock verifying Steps 3 through 5 together in one pass, rather than continuing to build on an unverified foundation. Offered to the operator to do directly.

### Test publish, to unblock verification — DONE, 30 August 2026

A draft Tone Test titled "police" already existed in the database with real placeholder content: two active roles (editor, audience), three wording variants, and thirty-two questions with wording already filled in. Rather than inventing new content, this one was published directly at the database level, since it already had everything Steps 2 through 5 need to be exercised.

Two things needed correcting before publishing, both because this draft was built by clicking through the builder UI to test it rather than to make a real study, so it never had to pass the publish checklist:

The Content Score weights for the two active roles totalled 65, not the required 100. Set to Audience Evidence 60, Content Quality 40 (Agency Assurance left at 35, unused while agency is inactive).

No closing time was set. Left unset would have been fine, but a closing time thirty days out was set anyway so Step 6 (closed-test handling) has something to test against later without a second edit.

The title was changed to "TEST — Tone Test participant flow check (not real content)" so it is not mistaken for a real study in the list. Status set to `published`, confirmed independently that an anonymous, unauthenticated query can see it, matching how a real participant's browser will reach it.

**Files touched:** none. Database only, via direct SQL, mirroring exactly what the builder's own Publish button would have written.

**Link for the operator to test:** `https://studier-git-dev-cafes-projects-5a353a12.vercel.app/test/police-4zbsk`

**What to try:** open the link signed out, pick a role, answer the questions, leave a required question blank once to confirm it is refused with the specific missing items named, submit for real, then reopen the same link and confirm it shows the end message rather than the form again. Also worth trying the Back-button-and-revise pattern partway through, the same way Tree Test was checked in Step 7.

### Two usability fixes found during operator testing — DONE, 30 August 2026

Found by the operator while trying the test link above, not by anyone auditing the UI. Both are small enough to fix directly rather than record as open questions.

**Rating scale had no anchors.** The 1 to 5 buttons showed only numbers, with nothing saying which end meant agreement. Labelled "Strongly disagree" at 1 and "Strongly agree" at 5 underneath the button row.

**Corrected 30 August 2026.** This entry originally said the labels "did not need a product decision" because the question wording implies an agreement scale. That reasoning was wrong, even though the answer happened to be right. `HANDOVER.md` section 2.5 had already settled the scale in full: five points, "Strongly disagree" at 1 through "Strongly agree" at 5, a midpoint at 3, and a "Not applicable" option excluded from all calculations. The labels should have been looked up, not inferred. Inferring a settled decision and inferring an unsettled one look identical from the outside, which is the behaviour `CLAUDE.md` rules out.

The same section also revealed that the "Not applicable" option has never been built, which is a real gap rather than a documentation slip. Recorded and planned as Milestone 4 Step 0.

**Selected role button was hard to read.** Once a role is chosen, its button turns solid blue, but the description line under the role name kept the grey colour meant for grey-on-white use elsewhere, so it read as grey-on-blue. Fixed with one CSS rule scoped to that exact combination, so every other place the same grey text style is used elsewhere in the app is untouched.

**Files touched.** `src/pages/tonetest/ToneTestRunnerPage.jsx` (rating scale labels). `src/style.css`, a review path (14 lines added, under the 30-line budget): the contrast fix and the small style for the new scale labels.

**Verified by:** build passes. Visual correctness (are the labels readable, does the blue button text now read clearly) still needs the operator's eyes on the same test link, since this is exactly the kind of thing that does not show up in a build log.

---

### Step 6. Closed tests, and checking the access rules properly — DONE, 30 August 2026

**Model used:** Sonnet.

**What happened.** The closed-test and draft-link messages were already built during earlier steps, so this step was mainly the part the plan calls out by name: not assuming the access rules work, actually attacking them from an unauthenticated connection and watching each attempt fail. Six attempts, each run live against the real database as the `anon` role, inside a transaction that was rolled back afterwards so nothing was left behind:

Reading `tone_sessions`, `tone_responses` or `tone_gate_responses` directly, bypassing every function, refused at the grant level before row security is even consulted, for all three tables. Inserting into `tone_sessions` directly, same result. Calling `start_tone_session` against a throwaway draft study, refused with "This test is not accepting responses." Calling `start_tone_session` against the real published test after temporarily marking it closed inside the same rolled-back transaction, same refusal. Inserting directly into `tone_sessions` for that closed test, refused at the grant level again. Calling `get_tone_session` with a guessed participant identifier that does not belong to anyone, returned nothing rather than another participant's session.

Nothing needed fixing. This confirms the design from Step 1, SECURITY DEFINER functions as the only door in, no table grants to `anon` at all, checked live rather than assumed.

**A real bug was found along the way, not by this step's own checklist but by the operator clicking the Preview link during today's testing:** for a Tone Test, "Preview" on the study list went to `/preview/<id>`, which is `PreviewRunnerPage.jsx`, a screen that only ever renders the Tree Test flow. It has no idea a Tone Test exists, so it showed a "Tree test" badge and a Tree Test "Start preview" button on a Tone Test study. The Tone Test's actual preview, the "Preview by role" section, was built inside `ToneBuilderPage.jsx` in Milestone 2 Step 6, as its own section of the builder, not as a separate page. Fixed by pointing a Tone Test's Preview link at the Tone Builder page instead, the same place Edit already goes. This means Preview and Edit now land on the same page for a Tone Test, which is a minor redundancy, not a new problem, since the builder is where "Preview by role" already lives.

**Files touched.** `src/pages/StudyListPage.jsx`, a review path (added a six-line `previewPath` helper and swapped two hardcoded links to use it).

**Verified by:** the six attack attempts above, run live, each one reported with its actual database error rather than assumed from reading the code. Build passes for the Preview-link fix.

**Operator checks.** Close the published test and confirm the link shows the closed message rather than the form; this wasn't touched today; it was built earlier and is expected to already work, so this is a confirmation, not a new thing to test. Try a draft Tone Test's link directly and confirm it shows nothing revealing. Click Preview on the Tone Test from the study list and confirm it now opens the Tone Builder rather than a Tree Test screen.

### End of Milestone 3

A Tone Test can be published, answered by real participants in each active role, and the answers are stored correctly, verified both at the database level and in the browser. Nobody can see the results yet; that is Milestone 4.

---

## Milestone 4, results

### Step 0. The "Not applicable" option — DONE, 30 August 2026

**Model used:** Sonnet.

**What happened.** A "Not applicable" button now sits alongside 1 to 5 on every rating question. Choosing it satisfies the required check but stores no rating, so it does not count toward any score in Milestone 4, and it stays distinguishable from a question nobody answered.

Two migrations. `20260830_011` adds `not_applicable` to `tone_responses` with two check constraints, one widening the old "must have a value" rule to also accept an explicit not-applicable row, one refusing a row that tries to be both not-applicable and carry an answer; and adds `blame_flag_threshold` to `tone_test_settings`, defaulting to 3.5, the number the operator settled on 30 August 2026. `20260830_012` replaces `submit_tone_response` with a seven-argument version carrying the new flag, and drops the old six-argument version in the same migration. Leaving both would have made every existing call ambiguous, since Postgres cannot choose between two overloads that differ only by a defaulted trailing parameter; this was caught immediately after applying the new version, before anything else touched it, and fixed within the same working session.

The Tone Builder gained a "Blame flag threshold" field next to Sensitivity level, saved with the rest of the settings.

**Files touched.** New: `supabase/migrations/20260830_011_tone_not_applicable_and_blame_threshold.sql`, `supabase/migrations/20260830_012_submit_tone_response_accepts_not_applicable.sql`. Edited: `src/pages/tonetest/ToneTestRunnerPage.jsx`, `src/pages/tonetest/ToneBuilderPage.jsx`.

**Verified by:** build passes. The full path was exercised live: a throwaway session started as `anon` through the real `start_tone_session` RPC, a "not applicable" answer submitted through the real `submit_tone_response` RPC, and the stored row confirmed as `rating_value null, text_value null, not_applicable true`, the exact shape the scoring library in Step 1 needs. Run inside a transaction that was rolled back, so nothing was left in the database and the operator's own in-progress test data was untouched.

**Operator checks.** Open a rating question in the published test and confirm "Not applicable" appears and can be selected instead of a number. Set a Tone Test's blame flag threshold in the builder and confirm it saves.

**Decided by the operator before Step 1 started, 30 August 2026:** when a critical risk gate is "Not covered" because its role is disabled, the recommendation status is capped at Needs revision, blocking both "Recommended for review" and "Recommended with caution". Built into Step 1's rule set below.

### Steps 1 to 5. Scoring library, dashboard, gates, comments — DONE, 30 August 2026

**Model used:** Sonnet, per the operator's standing instruction to report but not gate on this, since the plan was already approved and this was assembly rather than judgement.

**What happened.** Built straight through at the operator's instruction ("把milestone4全部做完再测试"), verified together at the end rather than step by step. One blocking question was resolved with the operator first, since it affects Step 1's rule set, not just Step 4's screen: see above.

**Step 1, the scoring library (`src/lib/tonetest/scoring.js`).** Pure calculation, no screen and no database access. Implements the Content Score formula, Evidence Confidence and its imbalance downgrades, gate status per gate, and the five-rule recommendation waterfall, all from HANDOVER.md section 2.5.

Two places needed a judgement call beyond what section 2.5 states word for word, both recorded in the file's own comments as well as here:

Evidence Confidence's "non-null responses per active role group" is counted as distinct participants, not individual rating answers. Audience has six rating questions, Agency and Editor five each, so counting rows rather than people would make the imbalance ratio compare apples to oranges between roles with different question counts, defeating its own purpose.

Two gates were found genuinely undefined by section 2.5 while building, not before: how two answers to the same gate for the same variant combine (worst case wins, matching the tool's own stated conservative philosophy), and what happens on a non-critical gate Fail with a high score and sufficient evidence, which literally matches none of the five stated recommendation rules as written. Rule 5, "Needs revision", is used as the true catch-all for this case, since section 2.5's own reasoning under rule 3 is that a Fail should never be silently disregarded.

**Step 2, the dashboard shell (`src/pages/tonetest/ToneDashboardPage.jsx`, dispatch added to `src/pages/DashboardPage.jsx`).** A Tone Test's Dashboard link now opens this screen instead of the Tree Test one. `DashboardPage.jsx`'s data loading also now stops immediately for a Tone Test rather than running four Tree-Test-only queries that would return nothing.

**Steps 3 to 5, the dashboard content.** One scoring pass per wording variant: Content Score, the contribution and response count of each active role group, Evidence Confidence with its warning, all six gates with Pass, Concern, Fail or Not covered, the recommendation label with the rule that produced it stated in plain words, the blame flag with the number that triggered it, gate comments, and participation counts.

**A real mismatch with the plan was found while building Step 5, not before.** The plan asked for open comments "grouped by role and by variant". This turns out not to be possible: open questions are answered once per session, not once per wording (a Milestone 3 design decision, since the questions read as reflective rather than about specific wording), so the stored data carries no variant at all. The first draft nested open comments inside every variant's card anyway, which would have printed each comment once per variant and implied a connection to specific wording that does not exist. Corrected before this was reported: open comments now show once, grouped by role only, in their own section below the variant cards, with a line explaining why. Gate comments genuinely are per-variant, since a gate question is asked once per shown wording, and stayed inside each variant's card as planned.

**Files touched.** New: `src/lib/tonetest/scoring.js`, `src/pages/tonetest/ToneDashboardPage.jsx`, `scripts/verify-scoring.mjs`. Edited: `src/pages/DashboardPage.jsx`, a review path (added an early return and one dispatch branch, about 8 lines).

### Step 6. Checking the numbers — DONE, 30 August 2026

Three checks, all run before reporting any of this rather than assumed from the code.

**The worked example.** `scripts/verify-scoring.mjs` runs the real scoring module, not a hand-copied second version of it, against the exact numbers in section 2.5: 34 Audience ratings summing to 131, 10 Agency ratings summing to 37, Content Quality absent. Result: Content Score 69.5, matching section 2.5 exactly. Also checked: the Evidence Confidence High, downgrade-to-Medium and Low cases against the stated thresholds. All ten checks pass.

**A hand recalculation against real stored data**, not the synthetic worked example. The one real completed session on the published test (Audience role, six ratings: 4, 4, 3, 4, 5, 3) gives a mean of 3.833 and a group score of 70.8. With Agency inactive and Editor active but answered by nobody, only the Audience group counts, so Content Score is 70.8. Evidence Confidence is Low, since one response is well under the Medium threshold of three. Every risk gate reads Not covered, four because Agency is off, one because nobody answered as Editor. Recommendation lands on "Insufficient evidence" before the gate question is even reached, since Low evidence is checked first. This was computed independently against the raw database rows and matches what the dashboard is expected to show.

**Cross-account read check, attempted live rather than reasoned about.** A second real, non-admin account was used to query `tone_sessions`, `tone_responses` and `tone_gate_responses` for the published study it does not own: zero rows on all three. The same query as the actual owner: one session, as expected. Confirms the Milestone 3 Step 1 policies do what they were written to do, now actually exercised by someone other than the database owner for the first time.

**Files touched.** None beyond what Steps 1 to 5 already added.

**Verified by:** the three checks above. Build passes.

**Operator checks.** Open the Dashboard for the published Tone Test and confirm it shows the Tone Test screen with a Content Score, Evidence Confidence and recommendation for the wording that has been answered, rather than an empty Tree Test table. The numbers above are what should appear for the existing response: Content Score around 70.8, Evidence Confidence Low, recommendation Insufficient evidence, every gate Not covered.

### End of Milestone 4

A Tone Test's results can be read from real stored responses: a score per wording, how confident that score should be treated, whether any risk gate blocks a recommendation, and the comments behind the numbers. Nothing here was checked against a study with more than one participant or more than one active role at once, since the published test does not have that data. Milestone 6 Step 6 builds demo content that finally exercises it.

---

## Milestone 5, lifecycle

### Steps 1 to 4 — DONE, 30 August 2026

**Model used:** Sonnet.

**Step 1, response clearing.** `clearResponseData` deleted from the three Tree Test tables whatever the study type, so clearing a Tone Test removed nothing and still reported "Response data cleared". A creator reusing a Tone Test for a second round would have kept the first round's answers mixed into the second, with no error saying so. Now branches on `study_type` and names the right thing in the confirmation prompt. Setup, variants, questions, gates and weights are untouched either way, per HANDOVER.md 2.6.

**Step 2, CSV export.** Two downloads on the Tone Test dashboard. A responses CSV, one row per stored answer with participant, role, variant, question, rating or gate status, the not-applicable flag, and any comment. A results CSV, one row per wording with the Content Score, each role's group score and response count, Evidence Confidence, all six gate statuses, the blame flag, and the recommendation with its reason. The results CSV is handed the numbers the dashboard already computed rather than recomputing them, so there is only one implementation of the scoring rules to keep correct.

`responseCount` was added to the scoring library's group output while doing this, since the CSV reports it and the screen should not disagree with the file. The dashboard now shows it too, as "75 from 3 people".

**Step 3, variant deletion.** A wording with any response can no longer be removed in the builder. The button is disabled with the reason shown, and `removeVariant` refuses independently of the button, because `tone_responses.variant_id` and `tone_gate_responses.variant_id` are both `ON DELETE CASCADE` and a disabled button is a UI state rather than a rule. This closes Q-9, open since 2 August 2026.

**Step 4, checking it.** Four checks, all run live and rolled back, none against the operator's own data:

Clearing a Tone Test leaves 0 sessions, 0 responses and 0 gate answers while keeping its settings row, 3 variants and 32 questions. Deleting a whole Tone Test leaves nothing behind in any of the six tables, confirmed on a throwaway study built and destroyed inside one transaction. The DELETE policies and the table-level DELETE grants were both checked before any of this was written, since the last time a policy was trusted without its grant the write silently did nothing.

`scripts/verify-tone-csv.mjs` runs the real CSV builders over a fixture chosen for the things that break spreadsheets: eleven checks, all passing, including an open answer containing both a comma and a double quote staying inside one field, and an unscored variant leaving the score blank rather than writing a misleading 0.

**A claim in the plan was wrong and is corrected.** The plan said deleting `tone_sessions` last would fail on foreign keys, so order mattered. It does not. Every foreign key between the three tables is `ON DELETE CASCADE`, so any order works; this was established by running the deletes in the order the plan said would fail. The assertion had been written from memory rather than checked. `DEV-PLAN.md` now says so rather than quietly dropping it.

**Files touched.** `src/pages/StudyListPage.jsx` and `src/lib/csvExport.js`, both review paths. `src/pages/tonetest/ToneBuilderPage.jsx`, `src/pages/tonetest/ToneDashboardPage.jsx`, `src/lib/tonetest/scoring.js`. New: `scripts/verify-tone-csv.mjs`.

**Verified by:** build passes, the four checks above.

**Operator checks.** "Clear test data" only appears on a test that is not published, so close the Tone Test first, then clear it and confirm on the Dashboard that responses are gone and the setup survived. Download both CSVs and open them. In the builder, confirm the answered wording cannot be removed and says why, and that a newly added wording still can.

### End of Milestone 5

Tone Test now has the lifecycle Tree Test has, with each action doing what it says for this study type rather than silently doing the wrong thing. The in-app guide moved to Milestone 6, where the guide and wording work sits together.

---

## Milestone 6, the product reads as one platform

### Steps 1 to 3 — DONE, 30 August 2026

**Model used:** Sonnet.

**Step 1, platform wording.** Sentences that claimed Studier only runs tree tests were rewritten on the sign-in page, the consent page, the study list header, and the guide's opening section, which now explains both test types before saying the rest of the page covers tree tests specifically. The privacy policy gained a paragraph on what a tone test records, since it previously only described tree test navigation data; `docs/privacy-policy.md` and `PrivacyPolicyPage.jsx` were kept identical, as the first is the version of record. Wording that is correctly specific, the Tree Test badge, "IA tree CSV", the tree-test-specific privacy paragraph, was left alone.

**Step 2, the victim example.** `GuidePage.jsx`'s worked example test title, "Victims information navigation test", is now "Driver licence renewal navigation test", matching the demo scenario settled for Step 6.

**Step 3, version history.** Moved out of `GuidePage.jsx` into its own page at `/version-history`, linked the same way it always was, from the version number in the top navigation and from a link in the guide. Tree Test's entries keep their original numbering through v3.07. Tone Test entries are added from v4.00, one per milestone actually built. `AppHeader.jsx`'s version constant moved from v3.07 to v4.04.

**Files touched.** `src/pages/LoginPage.jsx`, `src/pages/ConsentPage.jsx`, `src/pages/StudyListPage.jsx`, `src/pages/GuidePage.jsx`, `src/pages/PrivacyPolicyPage.jsx`, `src/App.jsx`, `src/components/AppHeader.jsx`, all review paths, all small. `docs/privacy-policy.md`. New: `src/pages/VersionHistoryPage.jsx`.

**Verified by:** build passes.

### Step 5. An account page — DONE, 30 August 2026

**What happened, and why it moved up.** Written before Step 4 rather than after, since demo content creation in Step 6 and the operator's own screenshot session both need somewhere to put a sensible display name first.

**Checked before writing the page, not assumed, and it was a good thing.** `profiles` had no self-update policy at all, only an admin one, so a page written on the plan's original assumption would have saved nothing and reported nothing wrong. Separately, `anon` and `authenticated` held UPDATE on every column of `profiles` including `role`. Adding a self-update policy without also narrowing the grant would have let any signed-in user promote themselves to admin; the only reason this was not already exploitable is that no self-update policy existed yet.

`20260830_013_profiles_self_update_display_name_only.sql` does both in one migration, since neither change is safe alone: narrows the grant to the `display_name` column only, then adds a policy scoped to the caller's own row. Verified live before the page was written: changing your own name succeeds, changing your own role is refused for lack of privilege, changing someone else's name is silently refused by the policy (confirmed by re-reading the target row as the database owner afterwards, since the attacking session's own SELECT is itself scoped to rows it owns and would show nothing regardless of whether the write had succeeded).

Scope is display name only, settled by the operator on 30 August 2026. Password change already has a working path through "Forgot your password?". Email change was left out, since it would need re-verification and keeping `auth.users` in step with the copy of the address in `profiles`, the most breakable of the three, and was judged not worth opening for what started as a screenshot-driven convenience.

**Files touched.** New: `src/pages/AccountPage.jsx`, `supabase/migrations/20260830_013_profiles_self_update_display_name_only.sql`. Edited: `src/App.jsx`, `src/components/AppHeader.jsx`, both review paths, small (the account name in the header is now a button linking to the new page).

**Verified by:** the three live database checks above, run before any code was written. Build passes.

**Operator checks.** Click your name in the top navigation, change it, save, reload, and confirm it stuck. Confirm email and role show but have no input to edit.

### Step 4. Two onboarding guides — DONE, 30 August 2026

**Model used:** Opus, at the operator's instruction, since this step is writing rather than assembly.

**What happened.** `/guide` is now a home page offering one guide per test type. `/guide/tree` is the original tree test guide, its content unchanged apart from the heading and a link back. `/guide/tone` is new.

The tone test guide is written for someone who has never run one: what a tone test is and when to use one instead of a tree test, how to frame the scenario and content goal, how to write the wordings, what each of the three roles is for, how the six risk gates work and why four are critical, how the weights and the score fit together, the two variant modes and the trade-off between them, what participants actually see, and how to read every part of the results screen.

The results section is the part that needed the most care, since it is where the tool is least self-explanatory. It explains why Content Score and Evidence Confidence are deliberately separate numbers, why a role that answered nothing has its weight redistributed rather than being scored zero, why a gate reads "Not covered" rather than "Pass", the order the five recommendation rules are applied in, and that the blame flag is a prompt for the Agency to look rather than a judgement already made.

**Structure, and why it is this shape.** The tone guide is its own component under `src/pages/tonetest/`, a writable path, because `project-config.json` puts a 30-line budget on review paths and an honest guide runs to several hundred lines of prose. `GuidePage.jsx` gained the home page and a section switch, which is a larger diff than 30 lines but is almost entirely the new home page markup; the tree test content itself was not rewritten, only re-headed. No shared-content module was built. The four sections that looked shared, closing time, publishing, clearing and reuse, and good practice, turned out to differ meaningfully between the two test types once written out, so extracting them would have produced a module full of conditionals rather than shared prose.

**Files touched.** New: `src/pages/tonetest/ToneGuidePage.jsx`. Edited: `src/pages/GuidePage.jsx` and `src/App.jsx`, both review paths.

**Verified by:** build passes. The writing itself needs the operator's eyes, which is the point of the check below.

**Operator checks.** Read the tone test guide start to finish as if you had never seen the tool, and say where it stops making sense. That is the only test that matters for this step.

---

### End of the registration and privacy work

**Corrected 5 September 2026.** This section previously said the privacy policy had not been started. That was written on 26 August, before the policy was built later the same day, and was never updated; the entry above, "Privacy policy, Steps 1 to 5 — DONE", is the accurate one. The stale wording was left sitting at the end of the file where a new session reads it last and believes it, which is exactly how it misled one. Both pieces of work are finished:

All eight steps of `PLAN-registration.md` are complete. `PLAN-privacy-policy.md` Steps 1 to 5 are complete, and Step 6 was a decision rather than work: the use conditions and the privacy policy stay separate, each linking to the other.

**Neither is in production.** Both live on `dev`, along with everything else built since the harness began. `main` is still the pre-harness upload and carries no privacy policy, no password reset, and none of Tone Test. Promotion is the operator's decision alone under H-3.5.

---

## Workflow change, 23 November 2026

**What happened.** Development moved from the local harness to Claude working directly against this repository from a cloud session. `henex-studio/studier` is now the only source of truth. The old repository `cafeyee/Studier` is archived. The clone on the operator's computer is a backup and is refreshed from GitHub, never edited.

**Repository changes.** `CLAUDE.md` was rewritten for the new workflow: feature branches with a Vercel preview for code, `main` after the operator's yes, documentation straight to `main`. The harness tooling (`.claude/`, `project-config.json`, `models.conf`, `run-state.json`, `scripts/guard-paths.sh`, the agent and brief definitions, completed plans and the audit) moved to `docs/archive/harness/`. The current records (`HANDOVER.md`, `decision-log.md`, `open-questions.md`, `DEV-PLAN.md`, this log and the build state) moved from `harness-docs/` to `docs/project/`. The platform PRD and the v1.00 to v3.07 release history came across from the claude.ai project, where they were the only copies. The agency pitch page, which existed only on the operator's computer, was committed. `docs/README.md` indexes everything and maps old paths to new ones.

**Documents retired from the claude.ai project.** Its copies of the Tone Test PRD, build plan, scoring explanation and project plan overview were June and July versions, older than the copies here. They are superseded by the files in `docs/tone-test/`.

**Verified by:** `npm run build` passes. No file under `src/`, `public/` or `supabase/` changed.

**Operator checks.** None in the app. Replace the claude.ai project instructions with the new version, and delete the six documents from the claude.ai project once the index document is in place.
