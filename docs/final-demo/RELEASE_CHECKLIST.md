# Agora release checklist

1. Review and merge the application PR into the Vercel project's configured production branch. Verify the deployment succeeded for the merged SHA and the live site serves `/api/v1/insights`. Check ordinary readiness and issue browsing too.
2. Migration [0014](../../db/migrations/0014_personalization_preferences.sql) is already applied to the existing Agora Supabase project. Supabase recorded it as `20261122182601`. Preserve the existing checksum and ledger entry.
3. Use [the reviewer matrix](ADVANCED_ANALYTICS.md) to create four ordinary reviewers. An authorized operator can use the [provisioning script](../../scripts/testing/provision_hosted_reviewers.mjs) after privately configuring the project Auth Admin key, publishable key, and four controlled email aliases as `AGORA_AUTH_ADMIN_KEY`, `AGORA_PUBLISHABLE_KEY`, and `AGORA_REVIEWER_EMAILS`. The script generates private passwords locally, logs in as each account, and checks saved preferences and returned analytics. Supply secrets through a private environment. The resulting credential file belongs under ignored `.local`.
4. On the deployed app, check each login and its profile, analytics, and relevant next steps. Confirm that edits survive reload and that the other reviewers' preferences are unaffected. Share the site URL and four verified logins through a private channel.
5. If the application release fails, use the prior verified Vercel deployment as the rollback target. The additive preference table can stay in place.

## Course acceptance

| Requirement | Evidence and remaining work |
|---|---|
| Two advanced functions | Explain the issue-ranking query and the uncertainty-aware community priority calculation separately. [Algorithm and profile examples](ADVANCED_ANALYTICS.md) |
| Search, joins, CRUD, and real data | Show issue search, linked evidence and its provenance, and real reviewer comment create, edit and delete. Verify provider sign-in on the merged release. |
| Independent instructor access | Verify four distinct password logins and their saved preferences on the hosted site. Hand off the verified credentials privately. |
| Final report | Include ER and relational schema, provenance, query and write paths, actual testing and remaining limitations, and accurate contributor attribution. |
| Two-minute product video | Record the approved release after completing the four-account walkthrough. |
