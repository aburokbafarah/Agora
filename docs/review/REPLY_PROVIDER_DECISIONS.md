# Reply and provider decisions — closure-v1

Recommendations for team approval, not implemented constraints. Public evidence and existing bundles remain unchanged.

## Comment A versus B

Assumptions common to both: Comment has stable id, one author, one issue and its own content/state; each child has at most one parent; any number of children can share a parent; roots are valid; parent/child must share issue; cycles are forbidden. Issue membership belongs to each Comment independently of whether it replies.

| Property | A: nullable parent in Comment | B: Comment + CommentReply |
|---|---|---|
| Ordinary FDs | comment_id → own fields including nullable parent | Comment: comment_id → own fields; Reply: child_comment_id → parent_comment_id |
| Conditional FD | Among nonroot comments, parent_comment_id → issue_id follows from same-issue rule; parent is not a Comment key | No issue_id in Reply, so that dependency is not duplicated locally; it still holds in the joined nonroot view |
| Root insertion | Insert Comment with parent NULL | Insert Comment only; no sentinel/NULL Reply row |
| Reply insertion | Insert Comment with parent, validate parent/issue/cycle | Insert Comment and Reply atomically; validate both endpoints/issue/cycle; rollback both on failure |
| Same-issue rule | Cross-row parent lookup; nullable column does not enforce equality | Cross-row endpoint lookup; two FKs alone do not enforce equality |
| Cycles/moves | Cross-row graph assertion with coordinated locking | Same graph assertion/locking; separate table does not solve concurrency |
| Parent deletion | Nullable FK must not silently SET NULL and lose thread semantics | RESTRICT parent reference; do not cascade Reply deletion and silently turn children into roots |
| Update anomaly | Parent reassign/move can leave stored issue membership inconsistent | Endpoint issue moves still need cross-row validation; fewer repeated facts in base relations |

**Recommend B.** This is the textbook relationship translation already represented by RepliesTo, with a simple optional edge and clear root semantics. The extra relation is justified by semantic separation/normalization, not a rule to minimize joins. On B's stated ordinary FDs each determinant is a key; A's nonroot partition is not 3NF because its non-key parent determines issue. B does not eliminate semantic dependencies in the join or the need to reject cross-issue/cyclic relationships.

Deletion: hard-delete an author's genuinely disposable, unreported leaf only. If it has children, a report target or retention need, replace body with a tombstone, retain Comment id/issue/author-tombstone and Reply edges. Hide for moderation without rewriting authorship. No automatic reparenting. Freeze issue membership of published threads; any exceptional coordinated move requires a separately authorized administrative transaction. Serialize/lock edge edits per issue or equivalent reviewed strategy; later tests must cover concurrent reciprocal insertions and issue moves. No SQL enforcement exists yet.

## Bounded provider model

| Choice | Benefit | Defect / cost |
|---|---|---|
| Existing IRS-only Organization(EIN required) | Simple reference import and snapshot join | Government/other legitimate provider cannot be represented without a false EIN or an unlinked display caption; registration is not service verification |
| Internal Organization id, optional unique EIN, official identity evidence/state | One stable provider FK for IRS-backed and non-IRS identities; snapshot lineage retained | Requires actual identity review and partial uniqueness; does not automatically discover service areas or availability |

**Recommend the second, using the existing Organization relation**, not a generic identifier/alias subsystem. PK organization_id is an opaque stable internal identity. Existing `ein:...` strings may be grandfathered as opaque internal keys and must never be recomputed when identity attributes change; non-IRS identities receive independent internal IDs only after genuine review. EIN is nine-digit text, nullable and unique among non-NULL values; it is **not a candidate key covering all organizations**. No fabricated EIN, automatic fuzzy merge, website-domain uniqueness or name uniqueness. Duplicate-provider investigation is manual and auditable; one site can represent multiple entities.

Organization stores display_name, official_url, verification_state (`registry_only`, `pending_review`, `identity_verified`, `rejected`, `archived`), actual identity reviewer/date/note. A registry-only display_name may later be initialized from the pinned IRS snapshot name and must be labelled registration-derived. It is not a verified legal/service brand. identity_verified requires an official authority/source identity decision by an actual Admin. For a government provider, an official government agency page can support identity without an EIN. For an IRS-backed provider, linking an official page to that EIN needs explicit official evidence; a name/NTEE/city match alone is insufficient.

OrganizationSnapshot remains keyed by organization+capture with source-record witness and original source attributes. Non-IRS organizations may have no IRS snapshot. An IRS snapshot requires the recorded EIN/source key to agree with the assigned identity; prevent casual EIN reassignment once snapshots exist. An exceptional identity correction needs a separate reviewed mapping/candidate preserving every original source record. Never replace an old snapshot with a current homepage or count its identity a second time.

Four independent claims:

1. **Existence/identity:** Organization review; IRS registration is a captured reference fact, not proof of current verified provider identity.
2. **Service geography:** no general organization-wide service-area claim is available. OpportunityGeography describes a separately sourced action/route's reviewed coverage, not all organizational services. Mailing location never supplies coverage.
3. **Published participation route:** Opportunity references an identity_verified Organization, official route URL/association evidence, fresh route_state=listed and reviewed geographic coverage. A real administrator publishes it. A research lead creates none of these rows by itself.
4. **Currently available scheduled slot:** not represented/verified by a generic route, VolunteerShift.hours_needed, Event time or a provider page. No slot/capacity subsystem is added. Specific real schedule facts can use the existing subtypes; the provider must still confirm current availability. No completion or signup is inferred.

The official-page research leads remain review-only, not imported organizations/opportunities or user activity. Provider/EIN/service/route decisions require real curators and team approval. This closure adds columns/conditional keys to the logical model, **not rows or changes to accepted data**; any approved later transformation needs a new versioned candidate.
