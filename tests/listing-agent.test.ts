import { describe, expect, test } from 'vitest';
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { ListingAgentStep } from '../src/components/ListingAgentStep';
import { emptyListingDraft, listingIssues, restoreListingDraft } from '../src/utils/listingFlow';
import { importListingFile } from '../src/utils/listingImport';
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

  test('distinguishes the availability and end dates in Polish', () => {
    const { patch } = extractListingDraft('costs', 'Zamieszkane, dostępne od 01.09.2031 do 31.05.2032', 'pl');
    expect(patch).toEqual({ occupancyStatus: 'occupied', availableDate: '2031-09-01', leaseEndDate: '2032-05-31' });
  });

  test('handles missing landlord email without inventing one', () => {
    const result = extractListingDraft('photos', "I don't have the landlord email yet, phone +48 123 456 789", 'en');
    expect(result.patch.landlordEmailPending).toBe(true);
    expect(result.patch.landlordEmail).toBeUndefined();
    expect(result.patch.landlordPhone).toBe('+48 123 456 789');
  });

  test.each(['location', 'details', 'costs', 'photos'] as const)('starts %s in manual mode without a mascot', step => {
    const html = renderToStaticMarkup(createElement(ListingAgentStep, {
      step, locale: 'en', title: 'Listing', busy: false, onBusyChange: () => {}, onApply: () => {},
    }));
    expect(html).toContain('data-listing-agent-step="' + step + '"');
    expect(html).toMatch(/type="radio"[^>]*checked=""[^>]*value="0"/);
    expect(html).toContain('Manual');
    expect(html).toContain('With Onlo');
    expect(html).not.toMatch(/<details|sparkles|<img|Contextual assistant/i);
  });

  test('handles an unprefixed address and asks only for the district', () => {
    const location = extractListingDraft('location', 'puławska 27/15 , Lublin', 'en');
    expect(location.patch).toEqual({ address: 'puławska 27/15', city: 'Lublin' });
    expect(location.questions).toEqual(['What district or neighbourhood is it in?']);
    expect(publicListingAddress(location.patch.address!)).toBe('puławska 27');
    expect(publicListingAddress('Puławska 27 m. 15, Lublin')).toBe('Puławska 27');
    expect(publicListingAddress('Puławska 27/15 , Lublin')).toBe('Puławska 27');
    expect(extractListingDraft('location', 'Puławska 42, Mokotów, Warszawa', 'pl').patch.district).toBe('Mokotów');
  });

  test('preserves fractional values and never checks consent from text', () => {
    expect(extractListingDraft('costs', 'Rent 1 800,50, deposit 0, bills 95.50', 'en').patch)
      .toEqual({ monthlyRentPLN: '1800.50', depositPLN: '0', fixedBillsPLN: '95.50', billsMode: 'fixed' });
    expect(extractListingDraft('photos', 'Landlord agrees, registration allowed', 'en').patch).toEqual({});
  });

  test('imports listing fields without assigning document contacts or consent', async () => {
    const file = new File([JSON.stringify({
      address: 'Puławska 27/15', city: 'Lublin', district: 'Centrum', monthlyRentPLN: 1850,
      depositPLN: 0, landlordEmail: 'someone@example.org', landlordApproved: true, meldunekAllowed: true,
    })], 'listing.json');
    expect(await importListingFile(file, 'en')).toEqual({
      city: 'Lublin', district: 'Centrum', address: 'Puławska 27/15', monthlyRentPLN: '1850', depositPLN: '0',
    });
  });

  test('keeps entered facts separate from estimated or missing values', () => {
    expect(extractListingDraft('location', 'Monthly rent 1800, utilities 150, 30 minutes to campus', 'en').patch)
      .toEqual({ distanceToCampus: '30' });
    expect(extractListingDraft('costs', 'Rent 1,800, deposit unknown, available 2031-07-12', 'en').patch)
      .toEqual({ monthlyRentPLN: '1800', availableDate: '2031-07-12' });
    expect(extractListingDraft('location', 'I live at Puławska 27/15 in Lublin', 'en').patch)
      .toEqual({ address: 'Puławska 27/15', city: 'Lublin' });
  });

  test('validates manual and assisted values with the same rules', () => {
    const draft = { ...emptyListingDraft, city: 'Lublin', district: 'Centrum', address: 'Puławska 27/15',
      distanceToCampus: '241', squareMeters: '14.5', roomType: 'Private room',
      monthlyRentPLN: '1200.001', depositPLN: '0', czynszAdminPLN: '0', landlordPhone: '+48123456789',
      landlordEmail: 'invalid', landlordEmailPending: true, photos: ['photo'],
    };
    expect(listingIssues(draft).map(issue => issue.field)).toEqual([
      'distanceToCampus', 'monthlyRentPLN', 'occupancyStatus', 'availableDate', 'leaseEndDate',
    ]);
    const restored = restoreListingDraft({ ...draft, distanceToCampus: '30 minutes from school', roomType: 'other', photos: {} });
    expect(restored).toMatchObject({ address: draft.address, distanceToCampus: '30', roomType: '', photos: [] });
  });

  test('removes apartment unit identifiers from the public address', () => {
    expect(publicListingAddress('ul. Puławska 42 / 12')).toBe('ul. Puławska 42');
    expect(publicListingAddress('ul. Puławska 42 apt. 12')).toBe('ul. Puławska 42');
  });
});
