# Optional Founded by Me aggregate reporting
The adapter counts Relok8 `profiles`, `listings` and `tenancies` database records (not unique active users, available listings, or completed placements). It sends only a UTC date and numeric count to the existing FBM production metric endpoint. Each table uses a distinct restricted FBM write credential. It makes no writes to the Relok8 database. Counts across paginated queries are observations, not an atomic database snapshot.

## Activate
1. In FBM Growth, choose Relok8 and select **Prepare Convex feeds**. Copy the generated JSON once.
2. In your Relok8 Convex dashboard, select the intended deployment. Add the private server-side environment variable `FBM_METRIC_FEEDS` with that JSON. Do not copy secrets into GitHub, client bundles, logs or chat. Leave absent in development and previews unless generating separately scoped test metrics.
3. Deploy the reviewed Relok8 Convex backend (using your existing deployment pipeline). Until the source is deployed and configured, no live metrics appear.
4. In Convex Functions, run the internal `fbmMetrics:sync` action. A successful response shows `configured: true`, `delivered: 3`, `failed: []`. Confirm the values in FBM Growth.
5. The cron runs daily at 06:45 UTC. It skips work when no secret is configured. Each metric stops instead of sending partial counts if its 100-page budget is exceeded. For larger tables, use maintained aggregate counters rather than raising the cap.

Rotate individual tokens in FBM by updating the corresponding credential in the existing JSON. To disable the feed, remove the environment variable and disconnect the FBM feeds. Existing observations are retained. The source does not mark milestones complete or publish investor records.
