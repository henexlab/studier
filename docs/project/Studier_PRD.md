# Studier Product Requirements Document

<!-- Platform PRD as of v3.07, written for the tree test platform before Tone Test existed. Moved into the repository from the claude.ai project on 23 November 2026. Tone Test requirements are in docs/tone-test/Studier_Tone_Test_PRD_v2_ScoringAligned.md, and the authoritative Tone Test product definition is HANDOVER.md section 2 in this folder. -->

## Product name

Studier

## Current version

v3.07

This version includes top navigation version access, an updated Guide, functional version history, clear response data support, test closing, locked review, pre task questions, IA tree CSV checks, dashboard exports, and Vercel Analytics support.

## Product summary

Studier is an internal web application for creating, publishing, running, and analysing tree tests. A tree test helps teams understand whether participants can find information in a proposed menu structure. Studier supports end to end test setup, participant response capture, dashboard review, CSV export, test closing, reuse of the same test, and basic operational guidance through an in app Guide.

## Background and problem

Teams need a lightweight way to test information architecture before investing in full website or service design. Manual tree testing can be slow, inconsistent, and hard to analyse. Existing general survey tools do not easily capture selected paths, first clicks, acceptable paths, skipped tasks, or task level correctness.

Studier solves this by giving creators a structured way to upload an IA tree, define tasks, set target paths, run public tests, and analyse task responses.

## Primary users

1. **Test creators**  
   Internal users who create tree tests, define IA trees, add tasks, publish links, and review results.

2. **Participants**  
   People who complete a published test using a public test link. Participants do not need an account.

3. **Admins**  
   Internal users with wider visibility across tests, owners, and operational settings.

4. **Researchers and analysts**  
   Users who export task and final question responses, clean datasets, and prepare findings.

## Goals

1. Let creators set up a tree test without custom development.
2. Let participants complete a tree test through a simple public link.
3. Capture task level response data for IA analysis.
4. Support exact, acceptable, wrong, and skipped result types.
5. Allow creators to preview tests before publishing.
6. Allow creators to close tests without deleting data.
7. Allow creators to clear response data and reuse the same test.
8. Provide CSV exports for deeper analysis.
9. Provide in app guidance and version history.
10. Keep participant data collection limited and privacy aware.

## Non goals

1. Studier is not a full survey platform.
2. Studier is not a full content management system.
3. Studier is not intended to collect names, contact details, case details, or sensitive personal information.
4. Studier does not currently provide multi round comparison dashboards.
5. Studier does not currently provide advanced statistical modelling inside the app.
6. Studier does not currently provide participant authentication.

## Key user journeys

### Journey 1, Create a new test

1. Creator opens Test collection.
2. Creator enters a test title.
3. Creator selects Add new test.
4. Studier creates a draft test with default welcome, privacy, end text, and data collection settings.
5. Creator is taken to the Study Builder.

### Journey 2, Configure test content

1. Creator edits welcome content.
2. Creator edits privacy content.
3. Creator optionally adds pre task questions.
4. Creator uploads or pastes IA tree CSV.
5. Creator checks CSV validation messages.
6. Creator adds tasks.
7. Creator selects target paths and acceptable paths from the tree.
8. Creator optionally adds final questions.
9. Creator chooses data collection settings.
10. Creator sets an optional closing time.

### Journey 3, Preview a test

1. Creator selects Preview test.
2. Studier opens preview mode.
3. Creator experiences the participant flow without saving responses.
4. Creator can return to the editor or test collection from preview mode.

### Journey 4, Publish and share a test

1. Creator returns to Test collection.
2. Creator selects Publish.
3. Studier checks whether the test has required content, a valid IA tree, tasks, and target paths.
4. If checks pass, Studier changes test status to Published.
5. Creator copies the public test link and shares it with participants.

### Journey 5, Complete a test

1. Participant opens the public test link.
2. Participant reads the welcome and privacy content.
3. Participant answers optional pre task questions if present.
4. Participant completes each task by selecting a path or skipping.
5. Participant may review completed tasks, but cannot change submitted answers.
6. Participant answers optional final questions.
7. Participant submits the test and sees the completion message.

### Journey 6, Close, clear, and reuse a test

1. Creator closes a published test when data collection is complete.
2. Closing the test prevents new public responses but keeps existing data.
3. Creator can export results before clearing data.
4. Creator can select Clear test data for a closed or draft test.
5. Creator can select Clear data and publish to reuse the same test for another response collection round.

### Journey 7, View and export results

1. Creator opens the dashboard from the test card.
2. Creator reviews task responses, correctness, skipped tasks, and final question responses.
3. Creator exports task CSV and final CSV.
4. Analyst can clean exports and compare response paths against the IA tree version.

## Functional requirements

### 1. Test collection

1. The system shall display all accessible tests in the Test collection.
2. The system shall support card view and list view.
3. The system shall display test title, status, link code, closing time, and owner where relevant.
4. The system shall allow users to create a new draft test.
5. The system shall allow users to open Edit, Dashboard, Preview, and public test link where relevant.
6. The system shall allow creators to publish, close, clear response data, clear data and publish, copy link, and delete tests according to status and permissions.

### 2. Study Builder

1. The system shall allow creators to edit title, welcome note, explanation text, privacy note, and end text.
2. The system shall allow creators to add optional pre task questions.
3. The system shall allow creators to upload or paste IA tree CSV.
4. The system shall validate basic CSV structure and show errors or warnings.
5. The system shall display a tree preview.
6. The system shall allow creators to add, edit, and delete tasks.
7. The system shall allow creators to add selected tree paths as target paths or acceptable paths.
8. The system shall allow creators to add final questions.
9. The system shall allow creators to configure data collection settings.
10. The system shall allow creators to set an optional closing time.

### 3. Publishing checks

1. The system shall prevent publishing if required setup information is missing.
2. The system shall prevent publishing if the IA tree is missing.
3. The system shall prevent publishing if no tasks exist.
4. The system shall prevent publishing if a task has no task text.
5. The system shall prevent publishing if a task has no target path.
6. The system shall prevent publishing if the closing time is already in the past.

### 4. Participant test runner

1. The system shall allow public participants to open published test links without logging in.
2. The system shall show a closed message when the test is closed or expired.
3. The system shall show welcome and privacy content before tasks.
4. The system shall show optional pre task questions before tasks.
5. The system shall show one task at a time.
6. The system shall start the tree collapsed for each active task.
7. The system shall record selected path, skip status, task ID, participant ID, and submission time.
8. The system shall optionally record match type, time taken, first click, click count, click history, backtrack count, depth, and hesitation flag.
9. The system shall allow participants to review completed tasks.
10. The system shall lock submitted answers in review mode.
11. The system shall show final questions after tasks.
12. The system shall save final responses and participant session completion.

### 5. Preview mode

1. The system shall allow creators to preview the participant flow.
2. The system shall not save preview responses.
3. The system shall provide links back to the editor and test collection.

### 6. Closing and reuse

1. The system shall allow creators to close a published test.
2. The system shall retain existing response data after close.
3. The system shall allow creators to clear response data for closed or draft tests.
4. The system shall require explicit confirmation before clearing response data.
5. The system shall allow creators to clear response data and publish the same test again.
6. The system shall only allow owner or admin users to clear response data.

### 7. Guide and version history

1. The system shall display the current version number in the top navigation.
2. The version number shall link to the Version history section in the Guide.
3. The Guide shall explain current Studier functionality.
4. The Version history shall list functional updates only and exclude visual polish and development process details.

### 8. Analytics

1. The system shall support Vercel Analytics in the deployed production app.
2. The system shall use the React analytics integration for Vite React.
3. The system shall not expect Vercel Analytics data from local development.

## Data requirements

### Core entities

1. **studies**  
   Stores study metadata, owner, title, slug, status, welcome text, privacy text, end text, closing time, and data collection settings.

2. **study_trees**  
   Stores IA tree CSV text and parsed tree JSON.

3. **study_tasks**  
   Stores task text, task order, target paths, and acceptable paths.

4. **study_final_questions**  
   Stores pre task and final question configuration.

5. **task_responses**  
   Stores task level participant responses, selected paths, correctness, timing, and optional behaviour data.

6. **final_responses**  
   Stores final and pre task question answers.

7. **participant_sessions**  
   Stores completion records for participant sessions.

8. **profiles**  
   Stores user profile data, including display name, email, and role.

## Permissions and security requirements

1. Public participants shall be able to submit task responses and final responses only for published tests.
2. Owner and admin users shall be able to view data for tests they are allowed to access.
3. Owner and admin users shall be able to delete response data for tests they own or administer.
4. Anonymous users shall not be allowed to administer tests.
5. The system shall discourage collection of personally identifying information through privacy notes and guide content.
6. The system shall use Supabase Row Level Security policies for data access control.

## Success metrics

1. Creators can create and publish a valid test without developer support.
2. Participants can complete a test without login.
3. Task response records are saved without RLS errors.
4. Final question responses are saved successfully.
5. Creators can export task and final response CSV files.
6. Response paths can be matched back to the IA tree version.
7. Creators can close and reuse tests without accidentally deleting data.
8. The Guide reduces repeated support questions.

## Risks and mitigations

### Risk 1, Participants enter personal information

Mitigation: The welcome and privacy content should clearly instruct participants not to enter names, contact details, case details, or sensitive information. The Guide also tells creators not to ask for identifying information.

### Risk 2, Old and new response data are mixed

Mitigation: The Clear test data and Clear data and publish actions let creators remove old response data before running the same test again.

### Risk 3, Response data is deleted by mistake

Mitigation: The clear action requires the user to type `CLEAR`, and the Guide tells users to export data before clearing.

### Risk 4, RLS blocks participant submissions

Mitigation: Public participant insert and update policies need to allow response submission for published tests, and owner and admin policies need to allow authorised data management.

### Risk 5, IA tree CSV format causes invalid tests

Mitigation: Builder CSV checks and readiness checks identify missing or invalid setup before publish.

## Future enhancements

1. Add testing rounds instead of clearing data, so old and new rounds can be compared.
2. Add dashboard filters by testing round, date, participant group, and task.
3. Add richer wrong path analysis directly in the dashboard.
4. Add first click summary charts.
5. Add dashboard level notes or findings export.
6. Add participant token support for stricter public response control.
7. Add full Guide search.
8. Add downloadable PRD or system documentation from the Guide.

## Open questions

1. Should Studier support multiple testing rounds as a formal feature instead of clearing data?
2. Should the dashboard include built in wrong path clustering?
3. Should admin users be able to create and manage version labels inside the app?
4. Should pre task questions be exportable as a separate CSV, or remain combined with final responses?
5. Should the public participant link include a test access token in future?
