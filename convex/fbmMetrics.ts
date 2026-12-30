import { internalAction, internalQuery } from './_generated/server';
import { internal } from './_generated/api';
import { v } from 'convex/values';
import { collectCount, metricKeys, parseFeeds, sendCount, type MetricKey } from './lib/fbmMetricsCore';

export const countPage = internalQuery({
  args: { table: v.union(v.literal('profiles'), v.literal('listings'), v.literal('tenancies')), cursor: v.union(v.string(), v.null()) },
  returns: v.object({ count: v.number(), done: v.boolean(), cursor: v.string() }),
  handler: async (ctx, args): Promise<{ count: number; done: boolean; cursor: string }> => {
    const result = await ctx.db.query(args.table).paginate({ numItems: 100, cursor: args.cursor, maximumRowsRead: 100 });
    return { count: result.page.length, done: result.isDone, cursor: result.continueCursor };
  },
});

export const sync = internalAction({
  args: {},
  returns: v.object({ configured: v.boolean(), delivered: v.number(), failed: v.array(v.string()) }),
  handler: async (ctx): Promise<{ configured: boolean; delivered: number; failed: string[] }> => {
    const credentials = parseFeeds(process.env.FBM_METRIC_FEEDS);
    if (!credentials) return { configured: false, delivered: 0, failed: [] };
    const date = new Date().toISOString().slice(0, 10);
    const failed: MetricKey[] = [];
    let delivered = 0;
    for (const key of metricKeys) {
      try {
        const value = await collectCount(cursor => ctx.runQuery(internal.fbmMetrics.countPage, { table: key, cursor }));
        await sendCount(credentials[key], date, value);
        delivered++;
      } catch {
        // Never log source rows, response bodies, or bearer tokens.
        failed.push(key);
        console.warn('FBM record-count sync failed for ' + key);
      }
    }
    return { configured: true, delivered, failed };
  },
});
