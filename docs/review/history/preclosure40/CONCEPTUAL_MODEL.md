# Recommended conceptual model and translation

Start with [overview.png](overview.png) or the editable [overview.svg](overview.svg). Open [conceptual_ER.html](conceptual_ER.html) for the detailed panels. `conceptual_model.json` is the editable semantic source; `overview.json` describes the overview projection. All SVGs are editable and have matching PNGs. Repeated boxes denote the same entity set, not extra tables. The overview omits some ternary author/reviewer roles; detailed panels/JSON govern those meanings.

Notation follows the supplied team textbook diagram: entity boxes with attributes inside, underlined semantic/inherited keys, double boxes for weak entities, identifying double diamonds, relationship diamonds, oval relationship attributes and ISA triangles toward the superclass. Endpoint min/max denotes relationship participation for one instance; arrows show at-most-one targets, filled dots exactly-one. Ternary joint keys are written explicitly. No crow's-foot tables or conceptual FK lists are used.

The recommended conceptual revision is generated before relational mapping. The 64-relation proposal/source is retained as baseline files; the recommended diagram shows the chosen scope, not every historical/deferred operational feature. Source/Derived Observation remain a justified total disjoint conceptual ISA by provenance, mapped to one Observation relation with optional source witness and role-input constraints. This avoids assuming every conceptual subtype must become a separate SQL table. Evidence→Observation/CrashRecord is total disjoint within recommended scope; manual Statistic is deferred.

Key corrections:

- LocalIssue DeclaresScope Geography with actual declaring administrator User, note/source URL/time; key LocalIssue+Geography. This is independently asserted scope, not a deduction from Cites, city or mailing address.
- Opportunity Covers Geography with actual reviewer and source note/time; key Opportunity+Geography. Venue Location and coverage Geography have different meanings. An approved discoverable action needs current reviewed coverage intersecting the issue scope; generic pending listings may have no coverage yet.
- Cites is Issue–Evidence–User (citation author), keyed Issue+Evidence. Rationale and linked_at attach directly to the Cites diamond. Facts can support many issues; actual citations require real authorship.
- DerivationInput is weak under DerivedObservation+input_role and references one SourceObservation. Different role entities can reference the same component. A binary set of (derived,component) pairs alone cannot encode repeated role assignments correctly.
- OrganizationSnapshot is jointly weak under Organization+DatasetVersion. SnapshotIdentity is an identifying ternary with that joint owner key; neither parent alone identifies a snapshot. SourceRecord remains a distinct alternate source witness.
- Inherited `user_id`, `issue_id`, `opportunity_id` and `evidence_id` are visible in subtype boxes. Geographic scheme context is part of identity; polygons are versioned Boundary relationship facts with source witnesses, not a second place.
- Connects retains directed requester/addressee roles. Contribution DirectSupport versus Through is an exclusive support choice; issue is resolved through Opportunity when indirect.
- Runtime recommendation relationships remain conceptual capabilities with derived score/explanation/policy hash; no persistent pair cache or new source facts. Arbitrary uploads, private Message and manual Statistic remain explicitly deferred historical contracts.

Translation folds many-to-one roles into the many-side relation. Optional one-to-one operational projections (uncertainty, parent comment, provider assertion, contribution support) can be folded without deleting their semantic constraints. Period/Method/Series retain distinct meanings. The compact reference and FD analysis distinguish those choices from FD-mandated decomposition.

All cardinalities/ISA are assumptions to review, not implemented enforcement. Comment cycles/same-issue rules, report target XOR/reviewer, contribution XOR/owner, subtype cover, reviewed geographic compatibility and publication eligibility require database/transaction enforcement later. No physical SQL or application has been implemented.
