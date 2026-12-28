export const PROPERTY_MIGRATION_VERSION = 1;

export function normalizeAddressPart(value: unknown): string {
  return typeof value === 'string'
    ? value.trim().toLowerCase().normalize('NFKC').replace(/\s+/g, ' ')
    : '';
}

export async function addressFingerprint(countryCode: string, city: string, address: string): Promise<string> {
  const normalized = [countryCode, city, address].map(normalizeAddressPart).join('|');
  const digest = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(normalized));
  return Array.from(new Uint8Array(digest), (byte) => byte.toString(16).padStart(2, '0')).join('');
}

export async function legacyLeaseSourceHash(lease: Record<string, unknown>): Promise<string> {
  const source = JSON.stringify({
    id: String(lease._id || ''),
    ownerId: lease.ownerId || null,
    landlordUserId: lease.landlordUserId || null,
    title: lease.title || '',
    address: lease.address || '',
    city: lease.city || '',
    moveInDate: lease.moveInDate || '',
    leaseEndDate: lease.leaseEndDate || '',
    monthlyRent: lease.monthlyRent || 0,
    deposit: lease.deposit || 0,
    status: lease.status || '',
    occupancyStatus: lease.occupancyStatus || null,
  });
  const digest = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(source));
  return Array.from(new Uint8Array(digest), (byte) => byte.toString(16).padStart(2, '0')).join('');
}

export function minorUnits(value: unknown): number {
  if (typeof value !== 'number' || !Number.isFinite(value) || value < 0) throw new Error('Invalid legacy money value');
  return Math.round(value * 100);
}

export function legacyListingStatus(status: unknown): 'published' | 'paused' | 'closed' {
  if (status === 'AVAILABLE' || status === 'PENDING_HOLD' || status === 'RESERVED_PENDING') return 'published';
  if (status === 'TRANSFERRED') return 'closed';
  return 'paused';
}

export function legacyTenancyStatus(lease: { occupancyStatus?: string; leaseEndDate?: string }): 'current' | 'ended' {
  const ended = typeof lease.leaseEndDate === 'string' && Date.parse(`${lease.leaseEndDate}T23:59:59Z`) < Date.now();
  return lease.occupancyStatus === 'vacant' || ended ? 'ended' : 'current';
}
