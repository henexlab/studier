# Studier documentation

This folder is the single source of truth for Studier's product and project documents. The claude.ai project keeps only its instructions and a pointer to this file. When a document here changes, the change is committed to this repository and nowhere else.

## Reading order for a new session

1. `project/BUILD-STATE-2026-09-07.md` for what is built and what is not.
2. `project/HANDOVER.md` section 2 for what Tone Test is. Section 2.5 is the authoritative scoring definition.
3. `project/decision-log.md` for every product decision, numbered S-x.y.
4. `project/open-questions.md` for what is still undecided. Read its header first: most of the file is answered, and only Q-5 and Q-8 remain open.
5. `project/DEV-LOG.md` for what happened, step by step, from August 2026 onward.

## project/

Current records about the platform and its development.

| File | What it is |
|---|---|
| `HANDOVER.md` | Tone Test product definition. Authoritative on scoring. |
| `decision-log.md` | Product, scope and delivery decisions. |
| `open-questions.md` | Undecided questions and document conflicts. |
| `DEV-PLAN.md` | The six milestone Tone Test development plan, all complete. |
| `DEV-LOG.md` | One entry per completed step of Tone Test development. |
| `BUILD-STATE-2026-09-07.md` | Snapshot of what was built as of 7 September 2026. |
| `Studier_PRD.md` | Platform PRD at v3.07, before Tone Test. |
| `Studier_development_log.md` | Release history from v1.00 to v3.07, before Tone Test. |

## tone-test/

Tone Test specification documents and stakeholder pages.

| File | What it is |
|---|---|
| `Studier_Tone_Test_PRD_v2_ScoringAligned.md` | Tone Test requirements. |
| `Studier_Tone_Test_MVP_Build_Plan_v2_ScoringAligned.md` | Task sequence, 21 tasks numbered 0 to 20. Owns task numbering. |
| `Tone_Test_Scoring_System_Explanation.md` | Rationale behind the three layer scoring model. |
| `Studier_Tone_Test_Development_Archive.md` | How the product thinking developed before the build. |
| `tone-test-pitch-agency.html` | Pitch page for government agencies. |
| `tone-test-pitch-evidence-base.html` | Evidence base page supporting the pitch. |
| `archive/` | Retired Tone Test documents. See the README inside. |

## privacy-policy.md

The privacy policy. `src/pages/PrivacyPolicyContent.jsx` holds the copy the app renders, and the two must match word for word.

## archive/harness/

The local development harness used from August to September 2026. It ran Claude Code on the operator's computer with path guards, review gates and a dev branch. It was retired on 23 November 2026, when development moved to Claude working directly against this repository. Nothing in it is maintained or enforced.

## Old paths

Documents written before 23 November 2026 refer to the old locations. They were not rewritten, so the history stays intact.

| Old path | New path |
|---|---|
| `harness-docs/HANDOVER.md` | `docs/project/HANDOVER.md` |
| `harness-docs/decision-log.md` | `docs/project/decision-log.md` |
| `harness-docs/open-questions.md` | `docs/project/open-questions.md` |
| `harness-docs/DEV-PLAN.md` | `docs/project/DEV-PLAN.md` |
| `harness-docs/DEV-LOG.md` | `docs/project/DEV-LOG.md` |
| `harness-docs/BUILD-STATE-2026-09-07.md` | `docs/project/BUILD-STATE-2026-09-07.md` |
| `harness-docs/` everything else | `docs/archive/harness/harness-docs/` |
| `.claude/` | `docs/archive/harness/dot-claude/` |
| `project-config.json`, `models.conf`, `run-state.json` | `docs/archive/harness/` |
| `scripts/guard-paths.sh` | `docs/archive/harness/scripts/guard-paths.sh` |
| `docs/tone-test/Studier_Project_Instructions.md` | `docs/archive/harness/Studier_Project_Instructions.md` |
| `harness-core/` (outside this repository) | Not carried over. |
