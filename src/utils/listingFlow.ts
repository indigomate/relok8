import { listingCities, publicListingAddress, roomTypes } from './listingAgent';
import { isDateOnly, validLeaseDates, leaseHasEnded } from './leaseTiming';
import { schoolDistanceMinutes } from './schoolDistance';
export function knownMonthlyCost(l: {
  monthlyRentPLN: number;
  czynszAdminPLN?: number;
  billsMode?: string;
  fixedBillsPLN?: number;
}) {
  // Add integer grosze rather than binary floating-point currency values.
  const grosze = (amount: number) => Math.round(amount * 100);
  return (grosze(l.monthlyRentPLN) + grosze(l.czynszAdminPLN ?? 0) + (l.billsMode === "fixed" ? grosze(l.fixedBillsPLN ?? 0) : 0)) / 100;
}
export function normalizeLandlordPhone(value: string = "") {
  const digits = value.trim().replace(/[()\s-]/g, "").replace(/^00/, "+");
  return /^\d{9}$/.test(digits) ? "+48" + digits : digits;
}
export function normalizeLandlordEmail(value: string = "") {
  return value.trim().toLowerCase();
}
export function validLandlordEmail(value: string = "") {
  const email = normalizeLandlordEmail(value);
  return email.length <= 254 && /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);
}
export function billsLabel(mode: string | undefined, fixed: number | undefined, locale: string) {
  const pl = locale === "pl";
  if (mode === "included") return pl ? "Media w cenie" : "Bills included";
  if (mode === "usage") return pl ? "Media według zużycia" : "Bills charged by usage";
  if (mode === "fixed") return pl ? `Media: ${fixed} PLN miesięcznie` : `Bills: PLN ${fixed} per month`;
  return pl ? "Media do ustalenia" : "Bills to confirm";
}
export const emptyListingDraft = {
  title: '', city: '', district: '', address: '', distanceToCampus: '',
  roomType: '', squareMeters: '', flatmatesCount: '', isFurnished: false,
  monthlyRentPLN: '', czynszAdminPLN: '', depositPLN: '', fixedBillsPLN: '',
  billsMode: '' as '' | 'included' | 'fixed' | 'usage',
  occupancyStatus: '' as '' | 'occupied' | 'vacant', availableDate: '', leaseEndDate: '',
  landlordName: '', landlordPhone: '', landlordEmail: '', landlordEmailPending: false,
  tenantName: '', tenantEmail: '', reasonForLeaving: '', listingDescription: '',
  landlordApproved: false, meldunekAllowed: false, photos: [] as string[],
};
export type ListingDraft = typeof emptyListingDraft;

export function restoreListingDraft(saved: Record<string, unknown>): ListingDraft {
  const draft = { ...emptyListingDraft };
  for (const [key, value] of Object.entries(saved)) {
    if (Object.hasOwn(draft, key) && key !== 'photos' && typeof value === typeof draft[key as keyof ListingDraft]) {
      Object.assign(draft, { [key]: value });
    }
  }
  if (Array.isArray(saved.photos)) draft.photos = saved.photos.filter(photo => typeof photo === 'string');
  if (!['occupied', 'vacant'].includes(draft.occupancyStatus)) draft.occupancyStatus = '';
  if (!['included', 'fixed', 'usage'].includes(draft.billsMode)) draft.billsMode = '';
  if (!listingCities.includes(draft.city)) draft.city = '';
  if (!roomTypes.some(type => type === draft.roomType)) draft.roomType = '';
  // Normalize old drafts that stored the whole travel-time label.
  if (/\bmin/i.test(draft.distanceToCampus)) draft.distanceToCampus = String(schoolDistanceMinutes(draft.distanceToCampus) ?? '');
  return draft;
}

type Issue = { step: number; field: keyof ListingDraft; message: string };

export function listingIssues(d: ListingDraft, pl = false): Issue[] {
  const issues: Issue[] = [];
  function check(step: number, field: keyof ListingDraft, valid: boolean, en: string, polish: string) {
    if (!valid) issues.push({ step, field, message: pl ? polish : en });
  }
  check(1, 'city', listingCities.includes(d.city), 'Choose a city.', 'Wybierz miasto.');
  check(1, 'district', !!d.district.trim(), 'Enter the district.', 'Podaj dzielnicę.');
  check(1, 'address', !!publicListingAddress(d.address) && d.address.length <= 500, 'Enter the street address.', 'Podaj adres ulicy.');
  if (d.distanceToCampus) check(1, 'distanceToCampus', /^\d{1,3}$/.test(d.distanceToCampus) && schoolDistanceMinutes(d.distanceToCampus) !== null,
    'Enter 1 to 240 minutes.', 'Wpisz od 1 do 240 minut.');

  check(2, 'roomType', roomTypes.some(type => type === d.roomType), 'Choose a property type.', 'Wybierz typ lokalu.');
  check(2, 'squareMeters', /^\d+(\.\d+)?$/.test(d.squareMeters) && Number.isFinite(Number(d.squareMeters)) && Number(d.squareMeters) > 0,
    'Enter an area greater than zero.', 'Podaj metraż większy od zera.');
  if (d.roomType === 'Private room' && d.flatmatesCount) {
    check(2, 'flatmatesCount', /^\d+$/.test(d.flatmatesCount) && Number.isSafeInteger(Number(d.flatmatesCount)), 'Enter a whole number.', 'Podaj liczbę całkowitą.');
  }

  function money(field: 'monthlyRentPLN' | 'czynszAdminPLN' | 'depositPLN' | 'fixedBillsPLN', min: number, max = 1000000) {
    const value = d[field];
    check(3, field, /^\d+(\.\d{1,2})?$/.test(value) && Number(value) >= min && Number(value) <= max,
      'Enter ' + min + ' to ' + max + ' PLN.', 'Wpisz od ' + String(min).replace('.', ',') + ' do ' + max + ' zł.');
  }
  money('monthlyRentPLN', 0.01, 100000);
  money('czynszAdminPLN', 0);
  money('depositPLN', 0);
  if (d.billsMode === 'fixed') money('fixedBillsPLN', 0.01);
  check(3, 'occupancyStatus', ['occupied', 'vacant'].includes(d.occupancyStatus), 'Select the current occupancy.', 'Określ stan zamieszkania.');
  check(3, 'availableDate', isDateOnly(d.availableDate), 'Select a move-in date.', 'Wybierz datę wprowadzenia.');
  check(3, 'leaseEndDate', isDateOnly(d.leaseEndDate) && !leaseHasEnded(d.leaseEndDate) && (!isDateOnly(d.availableDate) || validLeaseDates(d.availableDate, d.leaseEndDate)),
    'Choose a lease end after move-in that hasn’t passed.', 'Wybierz datę po wprowadzeniu, która jeszcze nie minęła.');

  check(4, 'photos', d.photos.length > 0, 'Add at least one photo.', 'Dodaj co najmniej jedno zdjęcie.');
  check(4, 'landlordPhone', /^\+[1-9]\d{7,14}$/.test(normalizeLandlordPhone(d.landlordPhone)),
    'Enter a valid phone number with country code.', 'Podaj poprawny numer telefonu z numerem kierunkowym.');
  if (!d.landlordEmailPending) check(4, 'landlordEmail', validLandlordEmail(d.landlordEmail),
    'Enter a valid email or choose to add it later.', 'Podaj poprawny e-mail lub zaznacz, że dodasz go później.');
  return issues;
}

export function invalidListingStep(d: ListingDraft): number | null {
  return listingIssues(d)[0]?.step ?? null;
}
export async function draftStore(
  mode: "read" | "write" | "delete",
  key: string,
  value?: any,
): Promise<any> {
  return new Promise((resolve, reject) => {
    const open = indexedDB.open("relok8-flow-drafts", 1);
    open.onupgradeneeded = () => open.result.createObjectStore("listings");
    open.onerror = () => reject(open.error);
    open.onsuccess = () => {
      const db = open.result;
      const tx = db.transaction(
        "listings",
        mode === "read" ? "readonly" : "readwrite",
      );
      const store = tx.objectStore("listings");
      const req =
        mode === "read"
          ? store.get(key)
          : mode === "write"
            ? store.put(value, key)
            : store.delete(key);
      tx.oncomplete = () => {
        db.close();
        resolve(mode === "read" ? req.result : undefined);
      };
      tx.onerror = () => {
        db.close();
        reject(tx.error);
      };
    };
  });
}
