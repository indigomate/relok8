const TOKEN_PATTERN = /^[a-f0-9]{64}$/;

export async function invitationKey(token: string): Promise<string> {
  if (!TOKEN_PATTERN.test(token)) throw new Error('Invalid or expired invitation');
  const digest = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(token));
  return `sha256:${Array.from(new Uint8Array(digest), (byte) => byte.toString(16).padStart(2, '0')).join('')}`;
}

export async function findInvitation(ctx: any, token: string) {
  const key = await invitationKey(token);
  const find = (value: string) => ctx.db
    .query('domainRecords')
    .withIndex('by_key', (query: any) => query.eq('kind', 'invitation').eq('key', value))
    .unique();

  // The raw-token fallback keeps invitations issued before this security upgrade usable.
  return await find(key) || await find(token);
}
