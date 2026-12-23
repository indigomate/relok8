import { describe, expect, test } from 'vitest';
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { ListingAgentStep } from '../src/components/ListingAgentStep';
import { extractListingDraft, publicListingAddress } from '../src/utils/listingAgent';

describe('contextual listing agent extraction', () => {
  test('extracts location without changing private unit policy', () => {
    const result = extractListingDraft('location', 'Warsaw, Mokotów, ul. Puławska 42, 30 minutes to campus', 'en');
    expect(result.patch.city).toBe('Warsaw');
    expect(result.patch.district).toBe('Mokotów');
    expect(result.patch.address).toContain('ul. Puławska 42');
    expect(result.patch.distanceToCampus).toBe('30');
  });

  test('extracts room facts only when explicitly stated', () => {
    const result = extractListingDraft('details', 'Furnished private room, 14 m², two flatmates', 'en');
    expect(result.patch.roomType).toBe('Private room');
    expect(result.patch.squareMeters).toBe('14');
    expect(result.patch.isFurnished).toBe(true);
    expect(result.patch.flatmatesCount).toBeUndefined();
    expect(result.questions).toHaveLength(0);
  });

  test('extracts costs and ISO dates for review', () => {
    const result = extractListingDraft('costs', 'Rent 2400 PLN, deposit 2500 PLN, administration 400 PLN, available 2026-09-01 until 2027-06-30', 'en');
    expect(result.patch.monthlyRentPLN).toBe('2400');
    expect(result.patch.depositPLN).toBe('2500');
    expect(result.patch.czynszAdminPLN).toBe('400');
    expect(result.patch.availableDate).toBe('2026-09-01');
    expect(result.patch.leaseEndDate).toBe('2027-06-30');
  });

  test('handles missing landlord email without inventing one', () => {
    const result = extractListingDraft('photos', "I don't have the landlord email yet, phone +48 123 456 789", 'en');
    expect(result.patch.landlordEmailPending).toBe(true);
    expect(result.patch.landlordEmail).toBeUndefined();
    expect(result.patch.landlordPhone).toBe('+48 123 456 789');
  });

  test('renders an accessible contextual assistant with a manual fallback', () => {
    const html = renderToStaticMarkup(createElement(ListingAgentStep, {
      step: 'location',
      locale: 'en',
      title: 'Location',
      description: 'Describe the location.',
      suggestions: ['Warsaw, Mokotów'],
      missing: ['district'],
      onApply: () => undefined,
      manualFallback: createElement('input', { id: 'manual-location', 'aria-label': 'Manual location' }),
    }));
    expect(html).toContain('data-listing-agent-step="location"');
    expect(html).toContain('aria-label="Suggestions"');
    expect(html).toContain('Enter manually or edit the details');
    expect(html).toContain('Manual location');
  });

  test('removes apartment unit identifiers from the public address', () => {
    expect(publicListingAddress('ul. Puławska 42 / 12')).toBe('ul. Puławska 42');
    expect(publicListingAddress('ul. Puławska 42 apt. 12')).toBe('ul. Puławska 42');
  });
});
