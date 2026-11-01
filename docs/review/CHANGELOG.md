> Historical pre-closure 40-relation review. Current focused recommendation: [DESIGN_CLOSURE.md](DESIGN_CLOSURE.md), closure-v1. Do not run the historical generator over the current model.

# Review consolidation change log

This candidate supersedes the 64-relation **proposal** for review, not accepted data or implemented SQL. Original team files and Phase 2 proposal files remain intact. [Individual audit](RELATION_RATIONALIZATION.md) accounts for all 64.

- 38 original contracts retained; eight one-to-one/support projections folded; 12 audit/configuration contracts represented by durable external files; two recommendation pair result sets computed; four feature contracts deferred for explicit team approval. Add two geography associations: recommended total 40.
- Fix the former changelog's “undirected Connects” statement. The original schema and revised recommendation retain **directed requester/addressee** semantics. Reverse requests are distinct; no canonical unordered pair constraint.
- Explicit LocalIssue→reporting Geography scope now appears conceptually and relationally. Opportunity coverage is separate from city venue and IRS mailing address, with actual reviewer/source provenance.
- Show inherited keys in subtype boxes and the joint Organization+DatasetVersion weak snapshot identification. DerivationInput is a role-keyed weak entity, so one component can serve multiple roles without impossible duplicate binary relationship tuples. Citation rationale/time attach directly to Cites.
- Recombine optional uncertainty/source witnesses into Observation, move shared method to Series, retain Period/Method dictionaries and source/version/row identity. Keep the original raw and accepted curated bytes. No measurement, censor/zero policy, source inclusion or geographic membership is changed.
- Preserve the two original advanced engines and directed social contracts. Proposed deferrals: private Message, arbitrary AssetUpload/Column profiling, manual Statistic subtype. Runtime recommendation results are not deferred functions. Original planned capabilities remain visible in the requirements matrix.
- Replace generic logical domains in the recommended worksheet; distinguish supported bounds/status enums, nullable uncertainty/censoring, source-token dates and exact decimal units. The FD analysis distinguishes mathematical decomposition from optional operational separation and documents conditional/materialized dependencies without blanket BCNF certification.
- Add official-page research with retrieval and recheck metadata, without creating accounts, listings, issues, verified IRS matches or participation. No source page establishes a current shift/capacity or completed contribution.
- PostgreSQL/Supabase is already selected by `src/pages/DevPlan.tsx`. Historical MySQL-default cautions do not reopen it as a blocker absent contrary instructor direction.

The accepted Phase 2 report/tests remain historical; new results, candidate manifests and design diagrams live under `docs/review/` and separately versioned curated paths. Review boundary only: no SQL/migrations/server/load/application/deploy/commit/push.
