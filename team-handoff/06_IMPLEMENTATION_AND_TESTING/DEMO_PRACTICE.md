# Safe professor-demo practice

Use the isolated local database and a genuine authorized identity/published issue when demonstrating real civic CRUD. Hosted Auth, actual user sign-in and genuine content setup remain pending. Until those exist, the executable synthetic version is **only** `tests/backend/run_tests.py`; it creates labelled fixtures, uses test-only signatures and removes all fixtures. Do not seed those people/issues as production content, weaken immutability or enable a token bypass for a live demo.

## Understand the operations

- `SELECT` reads rows. A JOIN follows keys between related facts; it does not make incompatible periods/universes comparable. EXISTS is a membership filter that avoids multiplying results.
- `INSERT` adds a row, subject to keys/FKs/CHECKs and authorization.
- `UPDATE` changes existing rows. Here the author, active profile and expected revision must match; successful edits increment revision.
- **DELETE removes rows. ALTER TABLE changes relation structure. DROP TABLE removes a relation.** These are different actions.
- `%s` placeholders bind values separately from SQL text. Do not interpolate user text or use it as a table/column name. Identifiers in migrations are reviewed code.
- A transaction commits all related writes or rolls them back together. A failed statement is not permission to silently retry non-idempotent POSTs.

## Genuine comment CRUD, when setup is authorized

1. Sign in as the genuine authorized demo user; obtain its real bearer access token through managed Auth. Do not put tokens in code, screenshots, handoff files or command history. Use an HTTP client with private environment/header storage. Configure exact local CORS origin if using a browser.
2. Choose a genuinely published issue and create an honest, clearly labelled demo question: `POST /api/v1/issues/<REAL_ISSUE_ID>/comments`, JSON `{ "body": "<GENUINE_DEMO_QUESTION>" }`, headers `Authorization: Bearer <PRIVATE_TOKEN>` and `Idempotency-Key: <NEW_UUID>`.
3. Search/list with GET `/issues/<REAL_ISSUE_ID>/comments`. Read the returned comment ID, revision and ETag; demonstrate that another user's token cannot modify it.
4. PATCH `/comments/<OWN_COMMENT_ID>` with a genuine wording correction and `If-Match: "<CURRENT_REVISION>"`. Reusing an old revision should return 412; no lost update occurs.
5. DELETE the same owned unreferenced root comment with current `If-Match`. It is physically removed. A replay of its old create key returns conflict rather than recreating it. Reusing one key with changed body is also rejected.
6. Show missing authentication/forged author/moderation fields being rejected. A concurrent civic-write lock conflict returns 409/retryable; retry the whole intended transaction deliberately after the lock is free, with the same submission key where applicable.

Do not practice DELETE on imported observations or genuine unrelated content. The current slice has no replies/reports; future referenced comments need restrictive references/tombstone handling before those features ship.

## Modify a SELECT safely

In `backend/queries.py`, locate `issues`/`evidence`. Practice changing a bounded filter or adding an already approved public field to SELECT, then run the relevant integration tests. Never expose private tables/columns. Changing ORDER BY also requires matching cursor semantics and tests; simply changing sort text can skip/duplicate pages. To show a straightforward sort exercise without pagination changes, use a disposable practice relation with a small SELECT, not the evidence endpoint.

## Add a column through a NEW migration

Draft (do not execute here) `db/migrations/<NEXT_VERSION>_demo_change.sql`. Explain the target, type, NULL/default/backfill and rollback consequences first. For accepted application schema, a change needs review and tests; never edit an applied migration to add the column. For unconstrained practice, use only a separate disposable practice database/schema.

```sql
-- Operator-only example in a disposable practice database, NOT Agora/shared data.
BEGIN;
CREATE SCHEMA demo_practice;
CREATE TABLE demo_practice.scratch(note_id integer PRIMARY KEY, body text NOT NULL);
INSERT INTO demo_practice.scratch VALUES (1, 'Disposable SQL practice');
ALTER TABLE demo_practice.scratch ADD COLUMN reviewed boolean NOT NULL DEFAULT false;
SELECT note_id, body, reviewed FROM demo_practice.scratch ORDER BY note_id;
DELETE FROM demo_practice.scratch WHERE note_id=1; -- removes a row
DROP TABLE demo_practice.scratch;                -- removes that relation
DROP SCHEMA demo_practice;
ROLLBACK; -- this rehearsal persists nothing
```

This is an unexecuted lesson, not a new migration or permission to run DDL against accepted/shared data. The runtime role cannot create schemas/tables or mutate source evidence. Use a separately authorized disposable database/operator account for DDL practice.

## Rejection and rollback

The backend test `test_failed_transaction_rolls_back_comment_and_request_reservation` creates a synthetic comment then deliberately raises division-by-zero inside the transaction; both comment and reservation disappear on rollback. `test_stale_write_and_missing_precondition_rejected` demonstrates precondition failures without overwriting a newer value. Inspect those exact functions rather than disabling constraints. Database-level source mutation/role escalation denial tests use the real restricted login. No destructive practice exercise was executed by this documentation task.

For the v2 comment list, use a valid bearer token to inspect server-derived is_owner. Never use display_name equality. Anonymous requests omit the flag; invalid/inactive bearer requests fail. Inspect no-store/Vary headers; CORS is not proof of authorization. Retry behavior uses virtual-clock tests, not real sleeps or expired-key fallback.

## Frontend practice now available

Open local /evidence for actual public data, definitions/MOE-CI/quality/provenance and county FARS counts. Change indicator/county/tract and load another page; each estimate remains a source-grain fact. /issues has an honest empty state until genuine publication. For comments, first obtain actual approved Auth configuration and genuine user/issue; no placeholder login. Then use the UI's server-owned Edit/Delete controls, retained retry key and revision conflict reload. Source code for requests is src/api/client.ts; full caller map is adjacent. Tests requiring identity use isolated mocked UI or cleaned backend fixtures, not synthetic production content.
