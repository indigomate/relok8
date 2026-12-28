export type HousingTerms = {
  currency: 'PLN';
  rentMinor: number;
  administrationMinor: number;
  depositMinor: number;
  billsMode: 'included' | 'fixed' | 'usage' | 'unknown';
  fixedBillsMinor?: number;
  availableFrom: string;
  leaseEndDate: string;
  advertisedNotes: string;
};

export function housingTerms(lease: {
  monthlyRent: number; czynszAdmin?: number; deposit: number;
  billsMode?: 'included' | 'fixed' | 'usage'; fixedBillsPLN?: number;
  moveInDate: string; leaseEndDate: string; description?: string;
}): HousingTerms {
  const minor = (value: number) => Math.round(value * 100);
  return {
    currency: 'PLN',
    rentMinor: minor(lease.monthlyRent),
    administrationMinor: minor(lease.czynszAdmin ?? 0),
    depositMinor: minor(lease.deposit),
    billsMode: lease.billsMode ?? 'unknown',
    ...(lease.billsMode === 'fixed' && typeof lease.fixedBillsPLN === 'number'
      ? { fixedBillsMinor: minor(lease.fixedBillsPLN) } : {}),
    availableFrom: lease.moveInDate,
    leaseEndDate: lease.leaseEndDate,
    advertisedNotes: lease.description?.trim() ?? '',
  };
}

export function sameHousingTerms(left: HousingTerms | undefined, right: HousingTerms) {
  return !!left && left.currency === right.currency &&
    left.rentMinor === right.rentMinor &&
    left.administrationMinor === right.administrationMinor &&
    left.depositMinor === right.depositMinor &&
    left.billsMode === right.billsMode &&
    left.fixedBillsMinor === right.fixedBillsMinor &&
    left.availableFrom === right.availableFrom &&
    left.leaseEndDate === right.leaseEndDate &&
    left.advertisedNotes === right.advertisedNotes;
}

export function housingTermsVersion(terms: HousingTerms): string {
  return JSON.stringify([
    terms.currency, terms.rentMinor, terms.administrationMinor, terms.depositMinor,
    terms.billsMode, terms.fixedBillsMinor ?? null, terms.availableFrom,
    terms.leaseEndDate, terms.advertisedNotes,
  ]);
}
