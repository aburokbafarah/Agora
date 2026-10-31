# Focused design closure — closure-v1

**Status: recommended for team review, not approved or implemented.** Passing tests and a relation count do not approve this model. This closure changes only the geographic compatibility authority, replies, provider identity and the concrete lifecycle/Stage 3 contracts. Accepted raw/curated bundles, pinned inputs and original team documents remain unchanged. No acquisition, PostgreSQL/Auth/migration/loading/backend/frontend/deployment/cloud work, commit or push is authorized or performed.

## Current model and external-review package

The current version is **closure-v1, 42 recommended relations**. The conceptual source was revised before translation. [Compact schema](model/COMPACT_SCHEMA.md), [FD worksheet](model/FD_WORKSHEET.md), [FD analysis](model/FD_ANALYSIS.md), [conceptual explanation](model/CONCEPTUAL_MODEL.md), [conceptual JSON](model/conceptual_model.json), [relational JSON](model/relational_schema.json), [overview PNG](model/overview.png) and [detailed gallery](model/conceptual_ER.html) describe this same version. SVG metadata contains the exact conceptual and relational source hashes; every diagram also has a PNG.

The separately packaged `agora-model-closure-v1.zip` is a self-contained public model bundle with those files, all 12 detailed panels plus overview (SVG/PNG), the focused decision documents, exact test results and standalone standard-library file-contract tests. Its internal MANIFEST.json lists exact member sizes/SHA-256; the separately supplied `.index.json` records archive/manifest checksums. **No raw/private/curated datasets, credentials, source-row audit archive, or older 40/64 proposal is included.** Editable JSON/SVG and local HTML work offline. No outside Google Drive or database connection is needed to inspect it.

The previous 40 model is preserved in repository history/preclosure40, not substituted in this package. Accepted preclosure data files still follow their prior data contract: this design adds logical fields/relations, not newly curated rows. Any later approved projection needs a separate versioned candidate, not an overwrite.

## Recommended decisions and rationale

| Focus | Recommendation | Change from 40 | What remains unproved |
|---|---|---|---|
| Geographic compatibility | One small GeographyCompatibility relation, operation-specific capture/area/revision identity, actual reviewer and bounded validity; durable QC files remain external | +1 relation; external-only metadata no longer sole query authority | Actual approval rows, publication/pinning, guarded SQL paths/privileges, revocation races and map/query integration |
| Comment replies | Comment plus CommentReply(child,parent); roots have no edge; referenced parent is tombstoned | +1 relation; remove nullable parent from Comment and its local conditional redundancy | Same-issue/cycle/concurrent move enforcement and deletion transactions |
| Provider identity | Internal stable Organization id, nullable EIN unique when present, official source and explicit identity review; retain IRS snapshots | Columns/conditional keys, no new identity subsystem or relation | Real official identity/EIN matches, action coverage, active routes and scheduled availability |
| Lifecycle/Auth | Stable application profile with optional unique Supabase subject; provider owns email/passwords; explicit publication/archive/account/comment states and ownership | Columns/conditional keys; no competing Auth/email store | Team consent and later Auth/RLS/SQL/transaction behavior |
| Reporting scope | County/local geography remains explicit; city Location optional | LocalIssue.location_id becomes nullable; no relation-count change | Actual reviewed issue scope/civic authorship |
| Stage 3 | A dependency-closed 24-relation slice; genuine root-comment CRUD, not invented volunteering | Slice of final model, not a new replacement schema | Actual >10,000 loaded rows, code CRUD/search/rollback and demonstration |

Arithmetic is 40 + compatibility + replies = **42**. It is not a preferred count. Existing source/version/uncertainty/lineage decisions and explicit original feature promises/deferrals remain intact. The extra two relations address demonstrated integrity/normalization needs rather than adding speculative features.

### Compatibility closure

[COMPATIBILITY_CONTRACT.md](COMPATIBILITY_CONTRACT.md) defines exact keys, operation permissions, canonical revision/hash pin, absence/expiry/corruption/revocation behavior, query/map gates and the comparison with an external-only file. identifier_link confers no display/compare/aggregate authority. Comparison needs both reporting-area approvals plus identical source semantics. Current contract allows no aggregation recipe. Equal GEOIDs do not prove equal shapes. Missing/stale/corrupt/incompatible state fails closed; no silent latest-version fallback. Privileged owner/import SQL **can bypass** guards; normal roles must be restricted to reviewed paths. That boundary has not been implemented or tested in SQL.

### Reply and provider closure

[REPLY_PROVIDER_DECISIONS.md](REPLY_PROVIDER_DECISIONS.md) compares both reply representations and both identity approaches. Separating replies removes the repeated parent beside child issue from a base relation; it does not erase same-issue dependencies in the joined view, cycles or deletion/concurrency assertions. Organization's optional EIN is a partial unique constraint, not a universal candidate key. Official provider existence, service geography, route publication and available scheduled slot are four different claims. Existing research leads create no imported Opportunity or participation.

### Lifecycle closure

[LIFECYCLE_CONTRACT.md](LIFECYCLE_CONTRACT.md) is one concrete recommended policy: managed Auth subject mapping, canonical ASCII usernames, no application email uniqueness, active-account gates, ordinary-user draft submission/Admin publication, archival, owned activity correction/deletion, frozen opportunity issue/provider once referenced, parent tombstones and privacy-preserving account tombstones. All material choices require team approval. They are no longer vague implementation placeholders, but they are not recorded team decisions or implemented enforcement.

## Smallest honest Stage 3 boundary

[STAGE3_SLICE.md](STAGE3_SLICE.md) and [stage3_scope.json](stage3_scope.json) list the exact 24 required relations and 18 final additions, source-only selection, genuine configuration/content, one multi-relation provenance search, the exact proposed real-user comment CRUD sequence and later integrity/ownership/rollback tests. The five substantive sources project 38,207 actual source/map/definition records (38,091 conservatively excluding unavailable/censored measurements), **without IRS**. These are file projections, not loaded counts. No derived/subtype/uncertainty/lineage/fixture inflation.

The slice needs an actual operator/administrator, honest authored issue/citations/scope and controlled categories. It can demonstrate code CRUD by posting, correcting and removing a genuine question/comment. It does not require real completed volunteering, a fabricated event or a live opportunity. Keep contribution fixtures in tests. Two original advanced functions retain specific challenging programming plans; finished engines are not demanded at Stage 3.

## Verification actually performed

**87 tests passed, zero failures/errors/skips:** 66 historical regressions (the previous 40-contract tests explicitly use its preserved snapshot) plus 21 focused current closure tests. [Exact results and names](closure_test_results.json) distinguish the populations. The current tests cover positive map/same-series approvals and negative operation escalation, missing pins/entries, wrong captures/geographies, missing second-area approval, bad units/universes/periods/series, expiry/future/overlong validity, proposed/revoked/missing-reviewer, duplicate/malformed/mixed-revision and corruption. Canonical policy hashing repeats independent of row order. Reply fixtures exercise roots/edges, missing endpoints, cross-issue/self/duplicate/cycles and parent/report tombstones. Current-model keys/FK targets, conditional EIN/Auth keys, Stage 3 dependency closure and diagram source hashes also pass.

These are **file-level and synthetic contract tests**, not SQL, Auth or application enforcement. Positive policy fixtures contain synthetic reviewer approval only; no production geographic approval exists. Bundle member/source hashes and exclusions are checked separately during packaging; its standalone test suite can run without project data. The preserved-data regressions require repository inputs and are not shipped as raw datasets.

No actual network/database connection, loaded row count, SQL constraint/trigger, grant/RLS, transaction race/rollback, Auth deletion/session behavior, storage/performance, current provider slot or course grading acceptance has been verified. No curation value, source exclusion, geography/QC decision or accepted output was changed.

## What is settled versus pending

Settled evidence: pinned accepted source files/measure definitions and quality limits; actual preclosure counts/keys; 11 CDC-unmatched tracts retained; distinct 2020/2024 representations; no invented civic activity; PostgreSQL/Supabase already selected in the original proposal. This package freezes only **one exact recommended review version and its checksums**. It does not freeze team consent, business policy or untested enforcement.

Unresolved team decisions: accept the two added relations and bounded provider model; Auth/profile/email/username policy; real Admin designation/publication rights; compatibility/route validity and revocation; opportunity association freeze; parent and account tombstone/retention rules; previously proposed feature deferrals and advanced-function boundaries. Existing instructor clarification about manually curated official-page listings is needed before publishing those listings, not a reason to restart acquisition or block a source-evidence/comment-only Stage 3 slice.

Exact missing evidence: named team approval record/version; actual development Auth/environment owner and least-privilege role contract (secrets supplied securely later); real Admin subject/profile and reviewed issue/category/citation content; actual compatibility reviewer/batch if guarded operations are enabled; official provider/EIN/service/route verification before final opportunity publication; and all later database/application acceptance results. Provider/slot verification and final engines are not prerequisites for the minimal comment CRUD slice.

## Finite checklist before authorizing local database implementation

- [ ] Team accepts a named closure-v1 model/version, explicitly resolving the material policy choices above or recording a bounded amendment.
- [ ] Confirm the local-development-only target, owner, approved PostgreSQL/Supabase integration boundary and credential-handling channel. No production/shared writes are implied.
- [ ] Approve the 24-relation Stage 3 scope and dependency-closed source-selection plan; leave final features and research listings outside the first slice unless separately approved.
- [ ] Name actual Admin/content owners and approve the genuine demo-content/configuration workflow. No synthetic identities or participation as seed evidence.
- [ ] Approve the intended SQL permission/guard boundary, compatibility fail-closed policy and profile/archival/deletion contract; enumerate privileged bypass roles.
- [ ] Agree the later acceptance list: real loaded counts/checksums, FK/partial uniqueness/graph rules, owner/auth tests, guarded-query bypass/revocation, publication/account/contribution lifecycle and transactional rollback/concurrency.
- [ ] Review the self-contained bundle/manifest and authorize a separate versioned candidate if logical field changes require new data outputs.
- [ ] User explicitly authorizes **local database implementation** as the next task. This closure request does not provide that authorization.

No check is marked complete on the team's behalf. Provider final-content verification and instructor listing permission remain before their features are published; actual enforcement proof necessarily follows implementation. Stop at this review boundary.
