# Managed Auth adapter — deliberately not implemented

Portable migrations create `agora.app_user.auth_subject uuid` with a partial unique
index. There is no auth schema, fake auth.users table or application password/email
store. Profiles/Admin/content stay empty. Only the owner can provision them; no
application write role or endpoints are enabled.

After team approval and real identity setup, a separately reviewed Supabase adapter
can reference managed `auth.users(id)` and coordinate profile deletion/tombstones,
JWT/session/live-profile validation and RLS/ownership. The proposed SET NULL foreign
key is not applied to ordinary PostgreSQL. Closing/deleting a managed identity must
coordinate profile state before unlinking; portable CHECKs intentionally reject an
active profile with no subject. Provider username/email/retention/publication policy
is still a recommendation, not evidence of team consent. No passwords or secrets
belong in migrations, source data or reports.

## Developer bootstrap is not a runtime connection

`scripts/database/common.py` connects as the local OS/bootstrap operator before SET ROLE. It must never be imported or reused by backend runtime code. These NOLOGIN developer roles and the publication protocol do not authenticate a caller. Runtime login/credentials, managed-Auth adapter, authenticated role mapping and application write grants require separate authorization and testing. None were added by migration 0009.
