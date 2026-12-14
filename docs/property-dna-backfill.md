# Property DNA V2 backfill runbook

## Purpose

This runbook covers the controlled migration of existing legacy `leases` into the additive Property DNA V2 tables. The migration is internal-only and does not switch public reads to V2.

## Safety rules

- Do not run a write-mode migration until the matching dry-run has completed and its warnings have been reviewed.
- Run only one migration batch at a time for a given migration key and version.
- Use separate keys for dry-run and write mode.
- Each batch is one atomic Convex mutation. If a batch fails, its writes and checkpoint update roll back together; retry the same key/version/mode.
- Do not delete legacy leases or mappings during this phase.
- Do not automatically merge records with matching address fingerprints. They are marked `conflict` / `needs_review` for manual review.
- This migration does not make V2 the primary read path. That is a later cutover after reconciliation.

## 1. Dry-run

In the Convex dashboard, run the internal function `propertyMigration:backfillBatch` with:

```json
{
  "migrationKey": "property-dna-v1-dry-run",
  "version": 1,
  "mode": "dry_run",
  "batchSize": 50
}
```

Repeat the same call until the response reports `status: "completed"` and `hasMore: false`. The function resumes from the checkpoint stored in `migrationRuns`; do not pass a cursor manually.

The dry-run records progress in `migrationRuns` but does not create properties, tenancies, relationships, listings, mappings, or audit events.

Review:
- `processed`: number of legacy leases examined.
- `needsReview`: number of records with warnings such as missing tenant identity, unbound landlord email, missing photos, or possible duplicate address.
- `failed`: remains zero unless a future migration runner adds explicit per-record failure tracking.

## 2. Review warnings

For each flagged legacy lease:
1. Run `propertyMigration:previewLease` with its `leaseId`.
2. Verify the address and city.
3. Confirm whether the landlord is connected through the verified invitation flow; an email address alone is not authorization.
4. Review missing photos and duplicate-address warnings.
5. Keep possible duplicates separate until a human confirms the permanent property identity.

## 3. Write backfill

Only after reviewing the completed dry-run, run:

```json
{
  "migrationKey": "property-dna-v1-write",
  "version": 1,
  "mode": "write",
  "batchSize": 50
}
```

Repeat the same call until `status: "completed"` and `hasMore: false`. The write operation is idempotent through `legacyEntityMappings`; an already-mapped lease is not duplicated.

## 4. Reconciliation

Run `propertyMigration:reconcileLease` for each migrated lease. A clean record returns `mapped: true` and an empty `differences` array.

Do not switch any read path to V2 while mappings are missing, source hashes differ, or property conflicts remain unresolved.

## 5. Rollback posture

This phase is additive. Legacy `leases` remain intact and continue to support the current public marketplace. Do not remove legacy records as a rollback strategy. If reconciliation finds a defect, pause the cutover, fix the dual-write or migration logic, and rerun a new migration version after reviewing the impact.
