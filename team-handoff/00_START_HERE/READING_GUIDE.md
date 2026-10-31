# Read this first

Start with [the main page](../README.md), then spend five minutes on [CURRENT_STATE](../02_PROGRESS_AND_DECISIONS/CURRENT_STATE.md). For a review, read requirements → catalogue → pipeline → implemented slice → saved SQL tests → integration guide. For product decisions, read original proposal → decision log → unresolved decisions. For reproduction, read the input prerequisites before running any script.

## Status vocabulary

- **Proposed:** recommendation awaiting the named authority; not consent.
- **Technically reviewed:** examined and bounded by evidence; not team approval.
- **Locally implemented:** code/SQL exists for the isolated target.
- **Locally verified:** saved actual execution supports a stated claim in that environment.
- **Team-approved:** requires an explicit recorded team decision; none is invented here.
- **Deployed:** requires an actual authorized deployment and evidence; not performed here.

A dataset row is not an issue, organization registration is not a verified service provider, a published route is not a booked shift, and a test fixture is not participation. The term “exact” in source quality means an ordinary numeric token, not an error-free scientific measurement. Evidence, authored descriptions, reference categories, genuine user activity and synthetic fixtures remain distinct.

## Which files are authoritative?

The supplied course PDF and original team proposal define the course/product baseline. Current SQL is migrations 0001–0012 plus the runner; current implemented scope is the selected 24 relations. The full 42-relation model is the recommended future model. Saved backend/acceptance/correction results describe local verification; real Supabase verification is pending. Pinned manifests identify exact accepted data. Old 64/40-relation worksheets and zero-loaded reports are historical, not current implementation claims. Stage3 scope JSON is preserved historical closure input: its `status`/`actual_loaded_rows: 0` reflect design time; use current reconciliation for actual counts.

Copied support files are review material, not commands to run indiscriminately. Historical generators can overwrite a model, and database acceptance drivers perform test writes/maintenance. No main explanation needs a Google account or running database.
