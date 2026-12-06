# Decision log

## D33 — Extend existing engine and share canonical peer/provenance logic

- Date/timezone: 2026-12-05, America/Indianapolis.
- Authority: user explicitly directed building on teammates' engine and then requested writing the integration code. Local code/test/previously requested transfer only; no external writes, new data or deployment authority.
- Alternatives: retain separate descriptive comparison SQL versus reuse original comparison.sql with backward-compatible optional context. Chosen: shared canonical SQL and existing personalization service functions; reuse queries.provenance().
- Semantics: old default four placeholders/selected-release ordering/median type/result fields and original 6/3/2 and 70/30 formulas are retained. Optional strict question series is a bound value, not a global/session setting; fixed numeric guards and descriptive numeric aliases preserve newer response types. Existing topic-policy measure set remains two, independent of general analytics catalogue.
- Artifacts: backend/peer_stats.py, personalization.py, app.py, analytics/engine.py, canonical comparison.sql comment markers; [integration guide](../../docs/analytics/EXISTING_ENGINE_INTEGRATION.md), [verification](../../docs/analytics/ray_integration_verification.json), 14 new regressions and test-only frozen original SQL.
- Status: locally implemented and fixture verified (77 backend, 16 contract, 181 frontend, 6 Auth; typecheck/build). No actual hosted/browser/UI integration or team approval/deployment implied.
- Supersedes: the earlier parallel analytics_comparison.sql design and “shared comparison still pending” architecture-review recommendation. Preserves D31/D32 source/grain/alias safeguards and original proposal scope. Deleted file was our prior addition, not an original teammate file, recoverable in v2/v3 patches.

## D32 — Source-grain and measure-direction fidelity; typed adapter boundary

- Date/timezone: 2026-12-05, America/Indianapolis.
- Alternatives: accept bare positive insurance terms and ambiguous year numbers / assume county ACS, versus clarify before querying; implement Farah's UI now versus supply an additive typed contract.
- Decision: ACCESS2 requires explicit uninsured wording; current ACS is tract-only per 0015 and county ACS requests clarify. Years need reference-year wording, not an out-of-range ranking limit. Responses include human review text, result.kind, official unit/universe metadata and explicit correlation axes/coverage. Adapter reuses ApiClient.request and checks response shape; it does not implement or replace UI.
- Rationale: prevent semantically reversed rankings, invented county medians, misleading trends and frontend chart-axis/status mistakes. Source/rule fidelity precedes broader question acceptance.
- Artifacts: backend/analytics/interpret.py and engine.py; src/api/analytics.ts; tests/analytics and tests/frontend/analyticsTransport.test.ts; [latest verification](../../docs/analytics/ray_completion_verification.json).
- Status: locally implemented and verified against synthetic SQL/HTTP plus frontend regression/build and exact Python pins; actual hosted runtime/UI/team approval not verified.
- Authority: user's request to continue Ray's engine work; no new data import, migrations, external writes or scope deletion authorized.
- Supersedes: D31's original insurance alias and assumed geography examples only; broader curated scope/source acceptance/recommendation scoring unchanged. New approved time-series inputs require separate source/migration review.

## D31 — Curated-data question interpretation and descriptive statistics

- Date/timezone: 2026-12-05, America/Indianapolis.
- Alternatives: arbitrary text-to-SQL/LLM and uploads now versus bounded supported questions over the existing public observation contract; replace recommendation scoring versus a separate module.
- Decision/rationale: additive bounded module, parameterized SELECTs, consistent read-only snapshot and explicit compatibility/missingness. SQL calculates summaries/totals/rankings/peer statistics; standard-library Python calculates Pearson r and checks trend windows. No unsupported pooled, causal, forecast or single-period trend claims. No crosswalk, distance, geometry or geography reclassification operation is introduced.
- Artifacts: [guide/code map](../../docs/analytics/RAY_ANALYTICS.md), [verification](../../docs/analytics/ray_verification.json), backend/analytics, backend/sql/analytics_*.sql, tests/analytics.
- Status: locally implemented and fixture-verified; not verified through actual runtime/current data, integrated UI, team-approved or deployed.
- Authority: Ray's request authorizes his implementation, not external writes or removal of teammates' upload/profiling/sub-question obligations. Thresholds and curated scope are reviewable implementation policy, not instructor approval.
- Supersedes: no accepted source/model/migration decision; refines the local Data Analytics Engine subset only. Recommendation scoring is unchanged.

Dates not present in saved reports are explicitly unrecorded; no team approval is inferred. Status applies only to the stated technical scope. Decisions after this handoff need new entries, not retrospective edits to evidence.

## D01 — Scope/measure selection

- Date: 2026-10-29–30 capture period.
- Alternatives: All acquired measures vs six reviewed CDC measures and IN pilot.
- Rationale: Use reviewed definitions; retain other 34 raw/profiled; IN comparison and St. Joseph pilot.
- Affected artifacts: PHASE1_REPORT; cdc_measure_acceptance; rules.
- Status: **technically reviewed; locally verified**.
- Authority: User authorized progression; team product scope approval not recorded.
- Supersedes: —.

## D02 — ACS quality/derived rates

- Date: 2026-10-30 source review.
- Alternatives: Ordinary numbers vs explicit censoring and lineage.
- Rationale: Prevent sentinel/median misuse; keep MOEs attached; no fabricated derived MOEs.
- Affected artifacts: curate.py; PHASE2_MAPPING; phase2 rules.
- Status: **locally implemented and verified**.
- Authority: Technical review; exposure policy team review pending.
- Supersedes: —.

## D03 — Reporting geography/vintage

- Date: Phase 2 review; exact execution date unrecorded.
- Alternatives: City-only Location or equal-GEOID joins vs explicit scoped geography/version.
- Rationale: All tracts kept; shape representations differ; no compatibility inferred from IDs.
- Affected artifacts: Geography/Boundary; compatibility contract.
- Status: **locally implemented; no genuine approval rows**.
- Authority: Actual compatibility requires real authorized reviewer.
- Supersedes: City-only evidence linkage assumption.

## D04 — 64 → 40 relations

- Date: Rationalization review; exact date unrecorded.
- Alternatives: Keep each audit fact in SQL vs external durable audit and merged witnesses/uncertainty.
- Rationale: Bounded application design; external files remain checksummed; no arbitrary table-count goal.
- Affected artifacts: RELATION_RATIONALIZATION; review mapping.
- Status: **technically reviewed proposal**.
- Authority: Team approval not recorded.
- Supersedes: Initial 64-relation proposal.

## D05 — 42 full / 24 Stage 3

- Date: closure-v1 review; exact date unrecorded.
- Alternatives: External-only compatibility vs small relational approvals; parent column vs CommentReply.
- Rationale: Relational compatibility avoids unguarded paths; separate reply relation with explicit cross-row assertions.
- Affected artifacts: DESIGN_CLOSURE; REPLY_PROVIDER_DECISIONS; stage3_scope.
- Status: **technically reviewed; 24 selected relations locally implemented**.
- Authority: User authorized local slice, not all policies; team final design approval pending.
- Supersedes: D04 count and external-only compatibility.

## D06 — Provider identity

- Date: closure-v1 review; exact date unrecorded.
- Alternatives: EIN as universal PK vs stable internal ID/optional unique EIN.
- Rationale: Supports government/non-IRS entities without invented EINs; service geography/route/slot distinct.
- Affected artifacts: Organization/OrganizationSnapshot full model.
- Status: **proposed / technically reviewed; not implemented in slice**.
- Authority: Team plus curator policy; no imported opportunities.
- Supersedes: Earlier IRS-centric assumption.

## D07 — Explicit SQL/local isolation

- Date: Local foundation stage; exact date unrecorded.
- Alternatives: ORM or shared server vs versioned PostgreSQL/psycopg isolated target.
- Rationale: Course SQL visible; no remote fallback; NOLOGIN roles; owner/loader/reader separation.
- Affected artifacts: migrate.py; SQL0001–0008; acceptance.
- Status: **locally implemented and verified**.
- Authority: User explicitly authorized isolated local install/start/DB work.
- Supersedes: Design-only implementation prohibition, superseded by user authorization.

## D08 — Actual geometry status

- Date: Local v1 correction stage; exact date unrecorded.
- Alternatives: Draft SQL valid token vs accepted valid_original.
- Rationale: Fix SQL domain without modifying accepted data; atomic failed load preserved.
- Affected artifacts: 0005_preserve_geometry_status.sql; load_attempts.
- Status: **locally implemented and verified**.
- Authority: Technical correction within authorized local task.
- Supersedes: Initial draft CHECK domain.

## D09 — Identical evidence reruns

- Date: v2 correction stage; exact date unrecorded.
- Alternatives: Couple civic emptiness to every rerun vs evidence-only rerun after publication.
- Rationale: First target must be clean; later source verification must not reset genuine civic content.
- Affected artifacts: load.py; correction tests/reconciliation.
- Status: **locally implemented and verified**.
- Authority: User explicitly requested targeted correction.
- Supersedes: v1 civic-empty rerun contract.

## D10 — Publication reviewed edits/concurrency

- Date: v2 correction stage; exact date unrecorded.
- Alternatives: Metadata refresh shortcut vs pending_review gate and blocked overlapping transactions.
- Rationale: Title/body/child changes cannot bypass review; active admin required on publication; historical attribution retained.
- Affected artifacts: 0009; PUBLICATION_PROTOCOL; 15 actual SQL tests.
- Status: **locally implemented and verified; coarse developer protocol**.
- Authority: User requested local correction; future authenticated policy still team review.
- Supersedes: v1 timestamp-substitution loophole.

## D11 — Managed Auth/runtime security

- Date: closure-v1 through current review.
- Alternatives: Bootstrap SET ROLE reuse or second password store vs separate future least-privilege runtime.
- Rationale: Developer bootstrap must never run backend; UUID subject mapping and canonical usernames proposed; no fake auth.users.
- Affected artifacts: LIFECYCLE_CONTRACT; common.py; managed_auth README.
- Status: **proposed; boundary documented, no Auth adapter**.
- Authority: Team Auth/lifecycle approval + later authorization required.
- Supersedes: —.

## D12 — Living record, no sharing task

- Date: 2026-10-30 handoff clarification.
- Alternatives: Package/copy datasets now vs in-place references.
- Rationale: User clarified that documentation supports development and is not an external review gate; no ZIPs, snapshots or exports.
- Affected artifacts: README; data/README; UPDATE_PROTOCOL.
- Status: **documentation implemented**.
- Authority: User explicitly clarified scope.
- Supersedes: Earlier packaging/export request for this handoff.

## D13 — Living maintenance

- Date: 2026-10-30 handoff.
- Alternatives: One-off report vs milestone-triggered updates; snapshots only when separately requested.
- Rationale: Prevent stale zero-loaded/historical policies from becoming current instructions.
- Affected artifacts: UPDATE_PROTOCOL; AGENTS.md.
- Status: **documentation implemented; no tool compliance guarantee**.
- Authority: User expressly requested maintenance rule.
- Supersedes: —.

## D14 — Separate restricted backend login

- Date: 2026-10-30 backend stage. Alternatives: privileged bootstrap/SET ROLE reuse versus independent SCRAM/TCP login. Rationale: untrusted HTTP input must not acquire owner/import privileges. Artifacts: backend/db.py/config.py, 0010, provision_backend.py, actual security inspection. Status: locally implemented/verified. Authority: user authorized local runtime setup; no hosted/team deployment approval. Supersedes: developer-only connection being the only available SQL client; preserves its prohibition on runtime reuse.

## D15 — Managed JWT boundary with fail-closed missing configuration

- Date: 2026-10-30. Alternatives: decode/HS256 bypass versus reviewed ES256/RS256 verification with fixed-origin JWKS. Rationale: verify signature/issuer/audience/expiry/key selection, no token URL fetch. Artifacts: auth.py, token/API tests, BACKEND_ACCEPTANCE. Status: locally implemented/fixture-verified; hosted verification pending. Authority: user authorized implementation, real Supabase URL/algorithm not supplied; no remote account action. Supersedes: Auth boundary documentation-only state, not team lifecycle proposals.

## D16 — Owned root comments, explicit duplicate/lost-write handling

- Date: 2026-10-30. Alternatives: unrestricted table DML or blind retry versus bounded functions, active subject ownership, revision preconditions and request reservations. Rationale: prevent forged authors/moderation, duplicate submissions and stale overwrites. Artifacts: 0010, queries.py/app.py, tests, schema addendum. Status: locally implemented/verified; coarse 0009 overlap rejection retained. Authority: user authorized comment CRUD; future retention/erasure and broader concurrency remain team decisions. Supersedes: comment writes unimplemented; no new replies/participation features.

## D17 — Subject retirement before identity unlink

- Date: 2026-10-30 review correction. Alternatives: unlink alone versus permanent operational old-subject denial before complete profile tombstone. Rationale: unexpired JWT must not re-provision a removed identity. Artifacts: retired_auth_subject, 0011, OPERATOR_WORKFLOW, actual live-state/deleted-token tests. Status: locally implemented/verified with synthetic identities only. Authority: local correction authorized; real account-removal/retention/provider coordination not approved/executed. Supersedes: a future uncoordinated unlink flow, without weakening closure checks.

## D18 — Technical backend review package, no team sharing export

- Date: 2026-10-30. Alternatives: package entire handoff/data versus bounded backend code/evidence archive outside handoff. Rationale: user explicitly requested technical review while excluding team exports. Artifacts: docs/implementation/packages/agora-backend-review-v1.zip and checksum index (or next unused suffix). Status: packaging verification, not publication/deployment. Authority: current user task; D12 in-place dataset rule remains.

## D19 — Restore real test source in review evidence

- Date: 2026-10-30 focused review. Alternatives: claim absent evidence/reconstruct versus inspect repository and correct packaging. Actual test_api.py was present; v1 builder omitted tests/. Artifacts: backend_v1_test_inventory.json, package builder, tests/backend/run_tests.py and hashed saved results. Status: locally verified; authority: explicit user correction request; supersedes v1 incomplete package, not past test history. A preflight hash is not a retrospective attestation of execution.

## D20 — JWKS failure gating and single-flight

- Date: 2026-10-30. Alternatives: expiration-triggered repeated fetch/stale fallback versus common per-verifier refresh gate with 5/10/20/40/60-second capped failure backoff. Rationale: stop upstream retry storms while missing/expired keys fail closed. Artifacts: auth.py, test_auth.py, controllable clock/helper. Status: locally verified with signatures/mocked transport; real provider still pending. Authority: requested correction; supersedes D15's incomplete expired-cache throttling. No distributed rate-limit claim.

## D21 — Viewer-derived ownership and no-store

- Date: 2026-10-30. Alternatives: compare display names/client user_id versus bounded database-derived is_owner; selective caching versus simple all-API no-store. Rationale: same-name users are distinct, inactive profiles deny personalization, and identity responses must not be reused by caches. Artifacts: 0012, queries.py/app.py and API tests. Status: locally implemented/verified; authority: explicit user request, no production cache/team deployment approval inferred; supersedes unpersonalized-only authenticated listing and unspecified cache headers. No stored ownership attribute or new FD/relation added; CORS remains only browser-origin policy.

## D22 — Reuse existing interface and explicit API boundary

- Date: 2026-10-30 frontend stage. Alternatives: rebuild site/direct browser DB versus preserving React/Vite/MUI identity with one typed API client. Rationale: preserve teammate work and keep explicit Python/SQL security visible for course demo. Artifacts: App/Navbar/Home, api/client/types, four route pages, workspace CSS and demo map. Status: locally implemented/verified public integration; Auth UI mocked. Authority: user authorized frontend phase; no full product/team/deployment approval inferred. Supersedes: frontend integration pending, not original journey/deferrals.

## D23 — Correct prepared-statement cache under session reset

- Date: 2026-10-30 local. Alternatives: weaken DISCARD ALL or disable automatic persistent prepares. Rationale: actual browser/pool probe reproduced SQLSTATE 26000; keep identity reset and parameterized SQL while setting prepare_threshold=None. Artifacts: backend/db.py, repeated-checkout actual-login test, frontend_pool_integration.json. Status: locally verified 60/60 pooled, 30/30 HTTP, complete 44 backend suite. Authority: explicitly authorized necessary local integration correction. No migration/grant/source/model change. Supersedes: assumption that pooled DISCARD ALL and auto-prepare cache coexist safely.

## D24 — Honest Auth-unavailable and trusted browser origin

- Date: 2026-10-30. Alternatives: fake success/fixture login or presume project method versus gated real SDK. Rationale: actual project URL/browser-safe key/enabled method/approved callback/backend algorithm absent; no remote accounts may be invented. Artifacts: auth/provider/AuthContext, drawer/account, config example and tests. Status: implemented and mock-verified; real provider still pending. Authority: user authorized local flow, not remote account/admin action; team must supply actual config/identity. Supersedes: fake form-success behavior. Browser SDK is for Auth only, not bypassing SQL via direct Supabase data reads.

## D25 — Account-scoped retries and retained stale drafts

- Date: 2026-10-30. Alternatives: display-name ownership/blind retry/stale overwrite versus server is_owner, UUID reservation reuse, If-Match and explicit reload retaining draft. Rationale: preserve user intent and prevent duplicate/other-owner/stale UI state. Artifacts: Comments/usePaged/client and component/session tests. Status: locally mock-verified, public browser actual; genuine authenticated journey awaits real setup. Authority: requested frontend semantics, no new civic features or retention approval. Private drafts/keys are in-memory and cleared on logout/navigation, not a durable offline outbox.

## D26 — Preserve real-identity approval boundary; clarify evidence presentation

- Date: 2026-10-30 local. Alternatives: fabricate Auth/demo or proceed with independent public presentation and draft preparation. Rationale: no real configuration, consenting identity or approved administrator supplied. Status: presentation locally implemented/verified; issue draft proposed and evidence verified, not team-approved/published. Authority: user authorized local work, not remote accounts/hosted changes or inferred administrator rights. Artifacts: REAL_AUTH_E2E_ACCEPTANCE, housing proposal, labels/common/Evidence, focused tests. Supersedes: presentation of internal exact token as a measurement claim; does not supersede lifecycle/Auth decisions.


## Real Auth configuration guidance / draft correction — 2026-10-30

User reports housing draft technically reviewed; removed misplaced Census-key sentence from CDC citation only. ACS redaction note retained; issue body/citations otherwise unchanged. Technical review is not approval to designate an administrator or publish. No genuine verified profile yet identified; next step is private local project configuration and real consenting sign-in, then verified subject/profile mapping, then separate explicit approval of exact local targets. No privileges/publication/hosted changes, new package or new tests in this documentation-only correction; prior saved 33 frontend / 44 backend / three public-browser results remain the latest. Configuration values/passwords/tokens must not be posted in documentation.

## D27 — Issue-first plain-language entry

Date 2026-10-31. User authorized after personal usability feedback. Alternative: lead with technical evidence controls. Rationale: start from a person's concern, explain the journey, keep accurate source detail secondary. Status: locally implemented/verified, no claim of general usability or team-wide approval. Affected: Home/Issues/Evidence/Navbar/common/labels/IssueDetail/CountyCrashes and focused tests. Supersedes previous evidence-first presentation, not underlying model, source semantics or approval boundaries.

## D28 — Guided topics and bounded real-title suggestions

Date 2026-10-31. User authorized guided browsing and Stage 3 audit. Alternatives: require exact title knowledge or invent issue examples as content. Chosen: topic navigation labelled as configuration plus existing published-only API datalist, no new endpoint/schema. Status locally implemented/verified; broader usability not established. Six options, 250ms debounce, abort/stale guards; failure keeps explicit search usable. Affects IssueDiscovery/Home/Issues/CSS/tests. Supersedes typed-search-only entry, not publication/Auth/compatibility contracts. No global Stage 3 completion approval inferred.

## D29 — Number-led topic cards use county figures; Road safety search is "crash"

Date 2026-12-02. Authorized by the user (data check reported first, then "go with recommendations").

Alternatives considered:
- Diabetes (the old topic indicator) or mental distress for the Health figure.
- An ACS rent figure for Housing. Not possible: ACS is only loaded at tract level.
- Keeping "traffic" as the Road safety search word. It finds none of the published issues, so the card would show "1 issue" but lead to an empty list.

Chosen:
- CDC PLACES uninsured adults (ACCESS2) for Health, because it matches a published Health issue.
- HOUSINSECU for Housing, and FARS fatalities for Road safety.
- "crash" as the Road safety search word.

Status: implemented and verified locally; not deployed. Supersedes D28's "traffic" search word only.

## D30 — Homepage map: county lookup in the browser; lock on discussion, not data

Date 2026-12-02. User-authorized after a read-only endpoint check.

Facts found:
- No ZIP lookup existed.
- No "persistence" measure exists.
- Priority scores are per topic.
- All area data endpoints are public.

Chosen:
- A static Indiana ZIP→county file from the Census 2020 ZCTA relationship file, by largest land share. ZCTAs are included when Indiana holds the largest share; others in the ZIP are listed as "Also in".
- In-browser point-in-polygon on us-atlas county shapes; no external geocoding.
- "Top issues in your area" means the `/for-you` ranking filtered to `area_match`.
- Housing and mental-health priority scores shown side by side.
- The account lock covers what people are discussing (comment activity) and saving an area, not the data itself, per the user.

Alternatives considered: a new backend ZIP endpoint (not authorized), and external geocoding (rejected for privacy). Status: implemented and verified locally; not deployed.
