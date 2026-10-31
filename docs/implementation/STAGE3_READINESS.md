# Stage 3 readiness — inspected 2026-10-31

**Not yet claimed complete.** Database scale, public search and application-code CRUD have local evidence. The team's genuine signed-in browser CRUD demonstration and instructor rehearsal remain unfinished. Course acceptance is the instructor's decision, not a test count.

## Authority and exact expectations

Supplied `Project Stages Requirements.pdf`, pages 2–4, directly rendered and read this audit. Stage 3 is a **15-minute initial working demonstration**. At least one member must attend and know every aspect. The handout requires real data (roughly 10,000+ items across five or more relations); project-code insert, database search with displayed results, update and delete; and a specific next-stage plan including advanced functions. Its grading section specifies >10,000 items and separately lists data, insert, update/delete, search and plans. Do not sum the printed percentages into a reconstructed rubric: the source's section numbering/weights are inconsistent.

The handout literally gives **“11:59pm, Monday, November 4, 2026”**; November 4, 2026 is Wednesday. Earlier handoff wording paraphrased this incorrectly. The playbook also mentions November 2. Confirm actual date/time and assigned demo slot with instructor; do not guess. Stage 3 location is 380 Fitzpatrick Hall unless other arrangements are made.

Stage 4 additionally requires two implemented useful, novel, technically challenging programmed advanced functions, several searches including a multi-table join, final report/files and a two-minute video. These final deliverables are not all prerequisites for Stage 3. A plain API call/basic query/chart does not satisfy the advanced-function standard. No deadline placeholder in the handout is resolved here.

## Measured status

| Stage 3 requirement | Current evidence | Status / remaining work |
|---|---|---|
| >10,000 real loaded items across ≥5 meaningful relations | Actual read-only SQL, [counts](stage3_current_counts.json): Observation 33,854 (33,738 ordinary numeric values), Geography 1,789, GeographyBoundary 1,696, Indicator 20, CrashRecord 848. Conservative sum 38,091; no subtype/provenance/fixture inflation | Locally verified. Display counts and explain grains during demo |
| Project-code search/display | React community facts → typed API → `backend/app.py` → `backend/queries.py:evidence`, trace_fact, restricted PostgreSQL; real public browser tests | Locally verified. Explain exact-source trace and why tract results are separate, not county averages |
| INSERT | Comment create route → parameterized `Q.create_comment` → `agora.backend_create_comment`; actual restricted-login tests with signed fixture identities | Code locally verified, fixtures cleaned. Genuine browser demo pending real Auth/profile/approved issue |
| UPDATE | Comment revision/If-Match → `Q.change_comment` → `agora.backend_change_comment` | Locally verified with fixtures; genuine browser exercise pending |
| DELETE | Owner-confirmed comment delete uses same checked transaction function | Locally verified with fixtures; genuine browser exercise pending |
| Concrete advanced plans | Two contracts below and reviewed REQUIREMENTS_MATRIX | Plans documented, engines not completed. Team must understand/explain scope and challenges |
| Live course demonstration | This runbook and DEMO_CODE_MAP | Not performed. Rehearse and confirm instructor arrangements |

The course does not explicitly require hosted Supabase or genuine accounts for Stage 3; those are our chosen application security/demo contract. Existing fixture tests prove application-code CRUD, not genuine public activity or an instructor-observed demo. Do not enable fixture login in normal runtime to close the gap.

## Two advanced-function plans to present

1. **Local Matching & Recommendation Engine:** eligible candidate generation for issues and opted-in people, followed by missingness-aware ranking on interests/location/real activity, deterministic tie-breaks and component explanations. Privacy/blocked-user/geography constraints are hard filters, not scores. Implement candidate retrieval and ranking separately; test exclusions, cold starts and changed preferences against independently expected results; measure bounded queries. Needs real reviewed issues/preferences and approved policy. No fabricated activity or automatic provider claims.
2. **Data Analytics Engine:** parse a bounded supported question grammar into a typed plan over indicator/unit/period/universe/geography; reject unsupported medians/prevalence rollups, incompatible comparisons and trends; execute bounded parameterized SQL and return calculations, uncertainty caveats and exact provenance. Validate with an adversarial labelled question set, independently calculated answers and resource limits. Compatibility approvals remain absent; unsupported comparisons fail closed. A language-model/API call alone is not the engine.

Both plans preserve original product scope, rather than inventing simpler replacement features. Final implementation effort/novelty must be demonstrated, not asserted from these plans.

## Fifteen-minute rehearsal

- 0–2 minutes: explain concern → facts → reviewed action → genuine participation; distinguish working slice from planned final features.
- 2–4: show actual counts above, five grains, ER/model slice and immutable-source/provenance design.
- 4–7: search housing facts, select an area, explain CI versus MOE, open source trace; show `queries.py` and actual parameterized SELECT/joins.
- 7–11: once configured/approved, real user inserts a labelled genuine question on approved issue, refreshes to read persistence, edits with revision, deletes and verifies disappearance. Show route → SQL function → transaction. Do not modify imported evidence. If access is still absent, report genuine demo pending and show isolated automated CRUD evidence without pretending it is live provider verification.
- 11–14: explain both advanced plans, challenge, inputs, rejection behavior and validation approach.
- 14–15: remaining limitations and questions. No deployment or feature completeness claim.

## Exact remaining gates

- Save actual browser-safe Supabase configuration locally; verify enabled method, approved callback and supported asymmetric algorithm. Use existing consenting account; no remote signup/settings changes without separate authorization.
- Real sign-in and verified subject → stable profile mapping/provisioning. **Then** obtain explicit approval for that exact profile's local administrator designation and the reviewed housing issue's exact publication. No authority is inferred from broad “achieve Stage 3” wording.
- Execute genuine local comment create/read/refresh/update/delete/logout and record actual results; second genuine account only if separately authorized.
- Team confirms actual date/slot, understands SQL and rehearses. No PR/commit/deployment authorized here.

## Current changes and tests

`src/features/IssueDiscovery.tsx` adds topic navigation (application configuration, not imported categories/issues) and native keyboard-capable datalist suggestions using existing bounded published-issue search. Requests wait 250ms, return at most six options, cancel on input change and ignore stale results. Empty/failure states permit search; there is no invented corpus. Home and Issues reuse the component; URL topic navigation resets query/pagination. Native datalist screen-reader/browser behavior still needs broader user-device testing; typing and topic links remain alternatives.

Saved current results: frontend_test_results.json, frontend_browser_results.json, backend_test_results.json and stage3_current_counts.json. No migration/backend behavior/source-data changes. No genuine account, administrator, issue or comment added. Final current totals/results are recorded in the living handoff after the run, with any failures/corrections distinguished from final passes.
