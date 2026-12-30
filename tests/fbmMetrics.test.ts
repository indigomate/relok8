import { describe, expect, it, vi } from 'vitest';
import { collectCount, parseFeeds, sendCount } from '../convex/lib/fbmMetricsCore';
const feeds = {
  profiles: { id: '11111111-1111-4111-8111-111111111111', token: 'fbm_' + 'a'.repeat(43) },
  listings: { id: '22222222-2222-4222-8222-222222222222', token: 'fbm_' + 'b'.repeat(43) },
  tenancies: { id: '33333333-3333-4333-8333-333333333333', token: 'fbm_' + 'c'.repeat(43) },
};
describe('FBM aggregate bridge', () => {
  it('is disabled until configured and rejects invalid or reused keys', () => {
    expect(parseFeeds(undefined)).toBeNull();
    expect(parseFeeds(JSON.stringify(feeds))).toEqual(feeds);
    expect(() => parseFeeds(JSON.stringify({ ...feeds, listings: feeds.profiles }))).toThrow();
    expect(() => parseFeeds('invalid')).toThrow('Invalid FBM_METRIC_FEEDS');
  });
  it('counts multiple pages and refuses a partial result', async () => {
    const read = vi.fn().mockResolvedValueOnce({ count: 100, cursor: 'next', done: false }).mockResolvedValueOnce({ count: 5, cursor: '', done: true });
    expect(await collectCount(read)).toBe(105);
    expect(read).toHaveBeenNthCalledWith(2, 'next');
    await expect(collectCount(async () => ({ count: 1, cursor: 'same', done: false }))).rejects.toThrow('did not advance');
    let i=0;
    await expect(collectCount(async () => ({ count: 100, cursor: String(i++), done: false }))).rejects.toThrow('no partial');
  });
  it('sends only date and numeric count to the fixed recipient', async () => {
    const transport = vi.fn().mockResolvedValue(new Response('{}',{status:200}));
    await sendCount(feeds.profiles,'2026-12-30',42,transport);
    expect(transport).toHaveBeenCalledWith('https://fbm-nine.vercel.app/api/metrics/ingest',expect.objectContaining({redirect:'error',body:JSON.stringify({date:'2026-12-30',value:42}),headers:expect.objectContaining({'X-FBM-Metric-Id':feeds.profiles.id})}));
    transport.mockResolvedValue(new Response('{}',{status:401}));
    await expect(sendCount(feeds.profiles,'2026-12-30',42,transport)).rejects.toThrow('HTTP 401');
  });
});
