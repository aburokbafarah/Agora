# Remaining requirements, decisions and evidence gaps

## Decisions needed from the team

- Confirm proposed managed Auth ownership, profile subject mapping, username canonicalization, lifecycle/moderation and deletion/tombstone policies. Local developer active-admin checks do not authenticate a caller. Preserve published history while defining retention/override rules.
- Choose accountable real curators and categories/issues/citations for housing, health/access and traffic safety. Categories are legitimate configuration; admin-authored issue text is genuine editorial work, not downloaded source evidence.
- Approve explicit product deferrals (private messaging, arbitrary upload/profiling, manual Statistic) and advanced-engine acceptance scope/weights/privacy/cold-start. Both original engines remain planned.
- Confirm official-page listing intake with instructor if proposal's dataset-only wording is binding; provider existence, reviewed service area, published route and scheduled capacity are separate claims. Existing research leads are not imported opportunities.
- Confirm course deadline discrepancy with instructor; no guessed final date or automatic platform approval claim.

These are not proof the whole 42-relation design has been approved. Scope decisions that affect new runtime behavior belong in the next task; this document adds no artificial approval gate.

## Implementation still required

Local backend, restricted runtime login and owned root-comment CRUD/search are implemented/verified with signed identity fixtures. Remaining: real Supabase provider/session/removal verification, hosted adaptation/RLS if required, real civic setup and genuine demo, genuine authenticated frontend demonstration and hardening, two advanced engines, final additional relations where needed, concurrency beyond coarse rejection, hosted deployment/security/backup/observability acceptance. No competing password store or fake auth.users. No fixture civic activity to satisfy course counts. Genuine created/edited/deleted demo comments can demonstrate CRUD without real completed volunteering.

Geographic map/comparison routes must remain unavailable until real reviewers approve compatible source/reporting/boundary contexts and tested guards enforce them. Geometry validity is not compatibility approval. Derived rates stay external until derivation lineage is implemented. IRS/provider publication needs verified identity/service facts; mailbox location alone is insufficient. Final ordinary SourceValue/QualityWarning audit artifacts remain external and restricted; durability/off-device backup has not been demonstrated by local hashes.

## Missing evidence / bounded claims

Latest backend-stage 44/31/15/87 results were actually executed locally; they remain saved evidence rather than independent provider verification. Full terminal transcripts, hosted/Supabase security tests, managed Auth deletion/session behavior, production concurrency/load benchmarks, real opportunity availability/eligibility/slots, real user feedback/activity, instructor acceptance, final report/video and team contribution/time attribution are absent. Online FARS terms were verified in prior review but no successful local terms snapshot is claimed. Census policy notes foreign-country/third-party rights caveats. No new redistribution or export is performed.

The backend stage used the recognized local target through actual restricted TCP and operator inspection connections. Saved post-test reconciliation confirms current source counts/fields and no fixtures. Existing frontend presence and previous packages do not establish deployed functionality. Neither excellence against the complete rubric nor production readiness can be claimed until their actual evidence exists.

## Next step

Stop at backend review. Next obtain real Supabase configuration and authorize genuine setup/genuine configuration/content testing, required corrections or hosted preparation separately. Keep this folder updated after that stage, corrections and material decisions. No documentation upload or external review is required merely to continue.

## Frontend review boundary

Actual public interface is integrated and visually/browser tested (three real smoke tests); 30 UI/client/provider tests use mocks, 44 backend tests use actual login/signed fixtures. Missing provider config and genuine identities/issues block real authenticated UI E2E. No account/admin/content was invented. Main JS chunk (~749 kB) and eight non-failing React lint warnings remain; full accessibility/security/performance and hosted cache/routing/session acceptance are untested. Other counties show official GEOIDs; no new county-name catalogue. FARS panel is county summary/publisher trace, not individual crash inspection/maps. No source/migration changes, data export, shared Supabase mutation or deployment.


## Real Auth preparation — 2026-10-30 local

Presentation refinements locally implemented: Source point estimate explanation, friendly estimate labels with original codes, full selected indicator. Current recorded tests: **33 frontend + 44 backend + three actual public-browser tests pass**, typecheck/build pass; authenticated provider flows remain fixture-only. Exact factual housing proposal verified with actual local public reads, but **not inserted or published**; administrator unassigned. Missing real project configuration, consenting identity and explicit administrator/content approval block genuine Auth/comment E2E. No migration/source/evidence changes or remote actions. See [acceptance](../../docs/implementation/REAL_AUTH_E2E_ACCEPTANCE.md) and [exact proposal](../../docs/implementation/LOCAL_HOUSING_DEMO_PROPOSAL.md). Prior frontend-stage 30-test evidence remains historical; current frontend total is 33. No Stage 3/production completion claimed.

## Conversation page — 2026-12-04

The `/conversation` page (branch feat/conversation) uses only existing comment routes. Backend work needed before these can ship: replies (parent reference plus reviewed tombstoning, as the 0010 note requires), reporting/flagging (a report table, a `POST /comments/{id}/report` route and an operator review workflow), an "edited" marker (an updated-at column) and, if areas grow past a few issues, an area-wide comments endpoint. No rate limit exists on comment creation.
