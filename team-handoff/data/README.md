# Existing data stays in place

Per the latest user clarification, **no data is copied or exported and no archive/snapshot is created**. This folder contains documentation only. Credentials, raw audit fields, private records, environments and database storage are not handoff inputs.

Repository-relative locations (ignored bulk data may be absent from another checkout):

- Accepted curation: `data/curated/phase2-v1-final/`; repeat: `phase2-v1-repeat/`.
- Review projection: `data/curated/review-v3-candidate/`; repeat: `review-v3-repeat/`.
- Current selected public source projection: `data/curated/stage3-v1/`; repeat: `stage3-v1-repeat/`.
- Raw inputs: paths listed in [pinned Stage 3 manifest](../../data/manifests/curated/stage3-v1.json), [Phase 2 manifest](../../data/manifests/curated/phase2-v1.json), [review-v3 manifest](../../data/manifests/curated/review-v3.json) and individual capture manifests under repository `data/manifests/`.

Manifest metadata is trackable; actual ignored datasets must not be silently force-added to Git. Raw-to-curated reproduction needs the separately listed pinned raw files, dictionaries, policy/definition context and code/dependency versions. Current Stage 3 loader validates those input pins even if the selected projection itself is available. A moving source URL is not a replacement for a missing checksum-matching input. Request authorized access if exact files are unavailable; this task does not reacquire data or grant redistribution permission.

The selected projection excludes IRS, derived rates, raw SourceValue/QualityWarning audit files, fake accounts/content/activity and 2024 boundary facts. It retains necessary nonsecret source/capture/row-key traceability and 2020 boundaries. Reuse findings and unresolved caveats are in the [catalogue](../03_DATA_SOURCES/CATALOGUE.md). A later sharing request requires a fresh bounded contents/terms/secret review; do not treat this pointer page as a blanket export approval.
