# Backend schema addendum to closure-v1

The conceptual full recommendation remains 42 relations; the implemented domain slice remains 24. Baseline model JSON/diagrams are preserved. SQL adds operational details rather than inventing new civic features:

- Migration 0010 adds `Comment.revision bigint NOT NULL DEFAULT 1 CHECK(revision>0)`. FD: comment_id determines revision and the existing comment attributes. It is an optimistic-write version, not a second comment observation or timestamp. No candidate keys change.
- Restricted `agora_meta.comment_submission` reserves `(author_id,request_id)` uniquely; comment_id is also unique. Either candidate key determines payload_sha256 and the remaining attributes. It intentionally has no FK to the physically deletable Comment: a reservation persists to prevent replay resurrection; a deleted comment target is expected history, not an unintended orphan. No raw body or token is stored there.
- Restricted `agora_meta.retired_auth_subject(subject PK,retired_at)` is an operational replay-denial reservation for coordinated identity removal. Subject determines retired_at. It is not an Auth user/password table or a public profile. Migration 0011 enforces reservation before old-subject unlink and rejects live subject reassignment.
- These two operational tables join the existing migration/import ledgers: four operational tables outside the domain-relation count. Views and bounded SECURITY DEFINER functions expose only public reads/owned writes to the separate backend login. They do not duplicate substantive records.
- Two workload indexes support published issue and visible comment cursor reads. 0009 publication guards remain byte-identical; comment writes now share the same conservative transaction lock. Source relations, accepted values, source-selection rules, existing candidate keys and old migration checksums are unchanged.

Normal-form statements are bounded by the above FDs. No generic identity subsystem, new issue subtype cover/exclusivity, CommentReply, contribution, opportunity, maps/comparison planner or advanced engine was introduced. Managed Auth integration/retention and real administrative decisions remain separately reviewed work.

## v2 ownership-listing addendum

0012 adds only backend_comments(issue,after,limit), a bounded owner-owned SECURITY DEFINER function returning public visible-comment fields plus is_owner for the transaction-bound active subject. Raw author IDs/profile fields remain inaccessible; no key, FD, relation count or accepted data changes. 0001–0011 remain unchanged. Anonymous API listing retains its unpersonalized public view; supplied invalid/inactive credentials are rejected.
