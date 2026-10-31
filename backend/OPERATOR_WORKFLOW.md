# Genuine content and identity operations — not executed

These are **developer/operator** procedures, never backend login permissions. Review team lifecycle/retention choices before using them with genuine people. No real administrator, hosted account or civic content was designated by this task.

## Genuine administrator designation

1. Configure/verify the intended Supabase project, supported asymmetric algorithm and live Auth behavior. A genuine authorized user signs in and provisions their own profile through `PUT /api/v1/me`; confirm their subject/profile via authorized operator inspection. Do not infer identity/authorization from a name/email or create a fake bootstrap user.
2. Obtain explicit operator/team authorization to designate that exact genuine profile. In the recognized isolated local DB, use a privileged operator session, not the backend credential. Parameterize the genuine UUID. Transaction outline (placeholders, not executable sample people):

```sql
BEGIN;
SELECT agora.serialize_backend_write();
-- Validate exact genuine UUID and active subject/profile; no username guessing.
SELECT user_id, account_state FROM agora.app_user
 WHERE user_id = :genuine_profile_uuid AND account_state = 'active'
 AND auth_subject IS NOT NULL FOR UPDATE;
INSERT INTO agora.admin(user_id,role_active) VALUES(:genuine_profile_uuid,true);
COMMIT;
```

The existing FK/profile triggers validate the structural requirements; SQL cannot prove that a human authorized designation. Never give `agora_backend` Admin DML or an admin-signup endpoint.

## Real categories/issues/citations

An authorized operator/curator authors actual taxonomy/configuration and an honest issue description. Use real profile UUIDs; no invented uploaders. Create a draft issue, explicit LocalIssue and reporting geographies where local, one or more genuine categories, and sourced citations with honest rationale. Inspect source fact/period/universe/uncertainty before citing it. After actual review, set pending_review and publish with the active genuine reviewer UUID and actual publication time. 0009 guards categories, scope, citations and reviewed text; publication requires those facts. Keep source provenance untouched. Do not use this outline to seed placeholders as production content.

After publication, any reviewed edits must withhold to pending_review first. Child edits while published/archived fail. Retired administrators keep historical publication attribution. Lock conflicts (`55P03`) mean rollback and retry the entire reviewed operation; do not remove the guard. This phase has no admin write HTTP endpoint.

## Coordinated managed identity removal

No managed-Auth deletion is implemented/executed here. Required future coordinator:

1. In a local SQL transaction acquire the civic lock, mark profile closing and revoke any active administrator role in a constraint-valid order (revoke Admin before closing); writes then fail even with an unexpired JWT.
2. Reserve the exact old subject in restricted `agora_meta.retired_auth_subject` **before** unlinking it. Migration 0011 rejects subject reassignment/unlink unless the old subject is reserved and the profile becomes a complete deleted tombstone. Preserve required civic UUID attribution; existing CHECK constraints still require NULL username/private fields/subject and `Deleted user`/hidden state. Do not hard-delete referenced profiles or cascade source/civic history.
3. Authorized managed-Auth removal/revocation must be coordinated separately and tested against the real provider. If the provider step fails, keep local closing/retired state and retry explicitly, not reactivate silently. Permanent subject denial stops stale JWT provisioning even after unlink. Never delete that reservation to “fix” an Auth error.
4. Team must approve retention/erasure and session-revocation behavior before genuine account deletion is exposed. Operational idempotency hashes and retired-subject metadata are restricted, not public response fields or evidence counts. No retention expiry is implemented automatically.

The current backend can provision/read an owned active profile and write root comments; it cannot grant admin, moderate, close accounts, publish issues or remove managed identities. JWT verification authenticates signatures/claims; an independently held runtime credential is trusted to set the transaction subject. It is not suitable for browsers, Supabase anon roles or untrusted SQL access.
