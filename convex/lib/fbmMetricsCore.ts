// Fixed source-side contract: only table counts and dates leave Relok8.
export const metricKeys = ['profiles', 'listings', 'tenancies'] as const;
export type MetricKey = typeof metricKeys[number];
export type Credential = { id: string; token: string };
export function parseFeeds(raw: string | undefined): Record<MetricKey, Credential> | null {
  if (!raw) return null;
  let input: unknown;
  try { input = JSON.parse(raw); } catch { throw new Error('Invalid FBM_METRIC_FEEDS configuration'); }
  if (!input || typeof input !== 'object' || Array.isArray(input) || Object.keys(input).length !== metricKeys.length) throw new Error('Invalid FBM_METRIC_FEEDS configuration');
  const feeds = input as Record<string, unknown>, output = {} as Record<MetricKey, Credential>;
  for (const key of metricKeys) {
    const value = feeds[key] as Credential | undefined;
    if (!value || typeof value.id !== 'string' || typeof value.token !== 'string' || !/^[a-f0-9]{8}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{12}$/i.test(value.id) || !/^fbm_[A-Za-z0-9_-]{43}$/.test(value.token)) throw new Error('Invalid FBM_METRIC_FEEDS configuration');
    output[key] = { id: value.id, token: value.token };
  }
  if (new Set(metricKeys.map(key => output[key].id)).size !== metricKeys.length || new Set(metricKeys.map(key => output[key].token)).size !== metricKeys.length) throw new Error('Each FBM metric requires its own credential');
  return output;
}
type CountPage = { count: number; done: boolean; cursor: string };
export async function collectCount(readPage: (cursor: string | null) => Promise<CountPage>): Promise<number> {
  let total = 0, cursor: string | null = null;
  for (let i = 0; i < 100; i++) {
    const page = await readPage(cursor);
    if (!Number.isSafeInteger(page.count) || page.count < 0 || page.count > 100) throw new Error('Invalid count page');
    total += page.count;
    if (page.done) return total;
    if (!page.cursor || page.cursor === cursor) throw new Error('Count pagination did not advance');
    cursor = page.cursor;
  }
  throw new Error('Count exceeded the 10,000-record safety budget; no partial observation sent');
}
export async function sendCount(credential: Credential, date: string, value: number, transport: typeof fetch = fetch) {
  // Fixed HTTPS origin; never send credentials or data to a configurable URL or follow redirects.
  const response = await transport('https://fbm-nine.vercel.app/api/metrics/ingest', {
    method: 'POST', redirect: 'error',
    headers: { 'Content-Type': 'application/json', Authorization: 'Bearer ' + credential.token, 'X-FBM-Metric-Id': credential.id },
    body: JSON.stringify({ date, value }),
    signal: AbortSignal.timeout(10000),
  });
  if (!response.ok) throw new Error('FBM metric delivery failed (HTTP ' + response.status + ')');
}
