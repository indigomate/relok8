export type ListingAgentStep = 'location' | 'details' | 'costs' | 'photos';

export type ListingAgentPatch = {
  city?: string;
  district?: string;
  address?: string;
  distanceToCampus?: string;
  roomType?: 'Private room' | 'Studio' | '1-bedroom' | '2-bedroom';
  squareMeters?: string;
  flatmatesCount?: string;
  isFurnished?: boolean;
  monthlyRentPLN?: string;
  czynszAdminPLN?: string;
  depositPLN?: string;
  billsMode?: 'included' | 'fixed' | 'usage';
  fixedBillsPLN?: string;
  availableDate?: string;
  leaseEndDate?: string;
  occupancyStatus?: 'occupied' | 'vacant';
  landlordPhone?: string;
  landlordEmail?: string;
  landlordEmailPending?: boolean;
};

export type ListingAgentExtraction = {
  patch: ListingAgentPatch;
  summary: string;
  questions: string[];
};

export function buildListingDescription(input: {
  locale: 'en' | 'pl';
  roomType: string;
  squareMeters: string;
  district: string;
  city: string;
  isFurnished: boolean;
  flatmatesCount: string;
  distanceToCampus: string;
  billsMode?: string;
}) {
  const pl = input.locale === 'pl';
  const type = pl
    ? ({ 'Private room': 'Pokój prywatny', Studio: 'Kawalerka', '1-bedroom': 'Mieszkanie z jedną sypialnią', '2-bedroom': 'Mieszkanie z dwiema sypialniami' } as Record<string, string>)[input.roomType]
    : input.roomType;
  const area = input.squareMeters ? (pl ? input.squareMeters.replace('.', ',') : input.squareMeters) + ' m²' : '';
  const city = pl && input.city === 'Warsaw' ? 'Warszawa' : input.city;
  const sentence = [type, area, input.district, city].filter(Boolean).join(', ') + '.';
  const details = [
    input.isFurnished ? (pl ? 'Lokal jest umeblowany.' : 'The home is furnished.') : '',
    input.flatmatesCount ? (pl ? 'Liczba współlokatorów: ' : 'Flatmates: ') + input.flatmatesCount + '.' : '',
    input.distanceToCampus ? (pl ? 'Dojazd do szkoły zajmuje około ' : 'Travel time to school is about ') + input.distanceToCampus + ' min.' : '',
    input.billsMode === 'included' ? (pl ? 'Media są wliczone w podane warunki.' : 'Utilities are included in the stated terms.') : '',
  ].filter(Boolean);
  return [sentence, ...details].join(' ');
}

export function publicListingAddress(value: string) {
  // A city or postal code may follow the unit. Remove the whole private suffix.
  return value
    .replace(/\s*(?:\/|#|(?:^|[\s,])(?:apt\.?|apartment|unit|flat|m\.|lok\.?|mieszkanie|lokal)\s*#?)\s*\d+.*$/iu, '')
    .replace(/\s*(?:\/|#)\s*[\p{L}-]+$/u, '')
    .trim();
}

const cityNames = {
  Warsaw: ['warsaw', 'warszawa'],
  Kraków: ['krakow'],
  Wrocław: ['wroclaw'],
  Gdańsk: ['gdansk'],
  Lublin: ['lublin'],
  Poznań: ['poznan'],
};
export const listingCities = Object.keys(cityNames);
export const roomTypes = ['Private room', 'Studio', '1-bedroom', '2-bedroom'] as const;

function cityIn(value: string) {
  const words = value.toLowerCase().replace(/ł/g, 'l').normalize('NFD').replace(/\p{M}/gu, '').split(/\W+/);
  return Object.entries(cityNames).find(([, aliases]) => aliases.some(alias => words.includes(alias)))?.[0];
}

function readLocation(text: string): ListingAgentPatch {
  const patch: ListingAgentPatch = {};
  const city = cityIn(text);
  if (city) patch.city = city;

  const parts = text.split(/[,;\n]/).map(part => part.trim()).filter(Boolean);
  for (const part of parts) {
    // Polish addresses are often pasted without "ul." and with the city after the unit.
    const street = part
      .replace(/^.*?\b(?:address(?: is)?|adres|at|przy)\s*:?\s+/iu, '')
      .replace(/^.*?\s+(?=(?:ul\.|al\.|aleja)\s)/iu, '')
      .replace(/\s+(?:(?:in|w)\s+)?(\p{L}+)\.?$/iu, (suffix, word) => cityIn(word) ? '' : suffix);
    if (!/^[\p{L}\d][\p{L}\d .'-]{1,70}?\s+\d+\p{L}?(?:\s*(?:\/|#|apt\.?|apartment|unit|flat|m\.|lok\.?|mieszkanie|lokal)\s*[\d\p{L}-]+)?$/iu.test(street)) continue;
    if (!/\p{L}/u.test(street) || cityIn(street) || /\b(?:rent|deposit|czynsz|najem|kaucja|bills?|utilities|media|admin|administration|phone|tel|pln|zł|pesel)\b/iu.test(street)) continue;
    patch.address = street;
    break;
  }

  const district = text.match(/(?:^|[,\s])(?:district|dzielnica)\s*:?\s+([\p{L}][\p{L} -]{1,50})(?=[,;.\n]|$)/iu)?.[1]
    ?? text.match(/(?:^|\s)(?:in|w)\s+([\p{L}][\p{L} -]{1,40})(?=[,;.\n]|$)/iu)?.[1]
    ?? (city && parts.length >= 2 && parts.length <= 4
      ? parts.find(part => !cityIn(part) && /^[\p{L}][\p{L} -]+$/u.test(part))
      : undefined);
  if (district && !cityIn(district)) patch.district = district.trim();

  const distance = text.match(/\b(\d{1,3})\s*(?:min(?:ute)?s?|minut(?:y|ę)?)\b/iu);
  if (distance) patch.distanceToCampus = distance[1];
  return patch;
}

function amountAfter(label: RegExp, text: string): string | undefined {
  const match = label.exec(text);
  if (!match) return;
  const rest = text.slice(match.index + match[0].length);
  const number = rest.match(/^\s*(?:(?:is|of|pln|zł|:|=)\s*){0,2}(\d{1,3}(?:[ ,\u00a0]\d{3})+|\d+)([.,]\d{1,2})?(?!\d|[.,/-]\d)/iu);
  if (!number) return;
  return number[1].replace(/[\s,]/g, '') + (number[2]?.replace(',', '.') ?? '');
}

function dateValue(value: string): string | undefined {
  const normalized = value.replace(/[.\/]/g, '-');
  const dayFirst = normalized.match(/^(\d{1,2})-(\d{1,2})-(\d{4})$/);
  if (dayFirst) return `${dayFirst[3]}-${dayFirst[2].padStart(2, '0')}-${dayFirst[1].padStart(2, '0')}`;
  return /^\d{4}-\d{2}-\d{2}$/.test(normalized) ? normalized : undefined;
}

function firstDate(text: string, expression: RegExp): string | undefined {
  const match = text.match(expression);
  return match ? dateValue(match[1]) : undefined;
}

function hasAny(text: string, words: string[]) {
  const normalized = text.toLocaleLowerCase();
  return words.some((word) => normalized.includes(word));
}

export function extractListingDraft(step: ListingAgentStep, input: string, locale: 'en' | 'pl'): ListingAgentExtraction {
  const text = input.trim();
  const lower = text.toLocaleLowerCase();
  const patch: ListingAgentPatch = {};
  const questions: string[] = [];

  if (step === 'location') {
    Object.assign(patch, readLocation(text));
    if (!patch.city) questions.push(locale === 'pl' ? 'W jakim mieście znajduje się lokal?' : 'Which city is the home in?');
    if (!patch.district) questions.push(locale === 'pl' ? 'Jaka jest dzielnica lub okolica?' : 'What district or neighbourhood is it in?');
    if (!patch.address) questions.push(locale === 'pl' ? 'Jaki jest adres ulicy? Nie publikujemy numeru lokalu.' : 'What is the street address? We will keep the apartment number private.');
  }

  if (step === 'details') {
    const area = text.match(/(\d{1,4}(?:[.,]\d+)?)\s*(?:m²|m2|sqm|square\s+meters?)/iu);
    if (area) patch.squareMeters = area[1].replace(',', '.');
    if (hasAny(lower, ['private room', 'pokój', 'pokoj', 'room in a shared'])) patch.roomType = 'Private room';
    else if (hasAny(lower, ['studio', 'kawalerka'])) patch.roomType = 'Studio';
    else if (hasAny(lower, ['2-bedroom', 'two bedroom', '2 bedroom', 'dwupokoj'])) patch.roomType = '2-bedroom';
    else if (hasAny(lower, ['1-bedroom', 'one bedroom', '1 bedroom', 'jednopokoj'])) patch.roomType = '1-bedroom';
    const flatmates = text.match(/(\d{1,2})\s*(?:flatmates?|roommates?|współlokator(?:ów|zy)?)/iu);
    if (flatmates) patch.flatmatesCount = flatmates[1];
    if (hasAny(lower, ['fully furnished', 'furnished', 'umeblowan'])) patch.isFurnished = true;
    if (hasAny(lower, ['unfurnished', 'not furnished', 'nieumeblowan', 'nie jest umeblowan', 'not fully furnished'])) patch.isFurnished = false;
    if (!patch.roomType) questions.push(locale === 'pl' ? 'Czy to pokój prywatny, studio, mieszkanie 1- czy 2-pokojowe?' : 'Is it a private room, studio, one-bedroom, or two-bedroom home?');
    if (!patch.squareMeters) questions.push(locale === 'pl' ? 'Jaki jest metraż w m²?' : 'What is the area in square metres?');
  }

  if (step === 'costs') {
    patch.monthlyRentPLN = amountAfter(/\b(?:rent|czynsz\s+najmu|najem)\b/iu, text);
    patch.depositPLN = amountAfter(/\b(?:deposit|kaucj[aeę])/iu, text);
    patch.czynszAdminPLN = amountAfter(/\b(?:admin(?:istration)?(?: fee)?|(?:czynsz )?administracyjn[yae]|czynsz\s+adm)\b/iu, text);
    patch.fixedBillsPLN = amountAfter(/\b(?:bills?|utilities|media|rachunki)\b/iu, text);
    if (hasAny(lower, ['bills included', 'utilities included', 'media w cenie', 'rachunki w cenie'])) patch.billsMode = 'included';
    else if (patch.fixedBillsPLN) patch.billsMode = 'fixed';
    else if (hasAny(lower, ['by usage', 'according to usage', 'według zużycia'])) patch.billsMode = 'usage';
    const available = firstDate(text, /\b(?:available|move[- ]?in|dostępn[aye]|od)\b[^\d,;\n]{0,16}(\d{1,4}[.\/-]\d{1,2}[.\/-]\d{2,4})/iu);
    const end = firstDate(text, /\b(?:lease ends?|end date|until|through|do|koniec umowy)\b[^\d,;\n]{0,16}(\d{1,4}[.\/-]\d{1,2}[.\/-]\d{2,4})/iu);
    if (available) patch.availableDate = available;
    if (end) patch.leaseEndDate = end;
    const occupied = /\b(?:occupied|living here|mieszkam|zamieszkane)\b/iu.test(text);
    const vacant = /\b(?:vacant|unoccupied|niezamieszkane)\b/iu.test(text);
    if (occupied !== vacant && !/\b(?:not|nie)\s+(?:occupied|vacant|zamieszkane)\b/iu.test(text)) {
      patch.occupancyStatus = occupied ? 'occupied' : 'vacant';
    }
    if (!patch.occupancyStatus) questions.push(locale === 'pl' ? 'Czy lokal jest obecnie zamieszkany, czy wolny?' : 'Is the home currently occupied or vacant?');
    if (!patch.monthlyRentPLN) questions.push(locale === 'pl' ? 'Jaki jest miesięczny czynsz najmu?' : 'What is the monthly rent?');
    if (!patch.depositPLN) questions.push(locale === 'pl' ? 'Jaka jest kaucja?' : 'What is the security deposit?');
    if (!patch.availableDate) questions.push(locale === 'pl' ? 'Od kiedy lokal jest dostępny?' : 'When is the home available?');
    if (!patch.leaseEndDate) questions.push(locale === 'pl' ? 'Kiedy kończy się obecna umowa?' : 'When does the current lease end?');
  }

  if (step === 'photos') {
    const email = text.match(/[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}/iu);
    const phone = text.match(/(?:\+|00)?\d[\d ()-]{7,16}\d/);
    if (email) patch.landlordEmail = email[0].trim();
    if (phone) patch.landlordPhone = phone[0].trim();
    if (hasAny(lower, ['no email', 'no landlord email', 'don’t have the email', "don't have the email", "don't have the landlord email", 'nie mam maila', 'nie znam email'])) patch.landlordEmailPending = true;
    if (!patch.landlordPhone) questions.push(locale === 'pl' ? 'Jaki jest prywatny numer telefonu właściciela?' : 'What is the landlord’s private phone number?');
    if (!patch.landlordEmail && !patch.landlordEmailPending) questions.push(locale === 'pl' ? 'Jaki jest e-mail właściciela? Możesz dodać go później.' : 'What is the landlord’s email? You can add it later.');
  }

  for (const key of Object.keys(patch) as Array<keyof ListingAgentPatch>) {
    if (patch[key] === undefined) delete patch[key];
  }
  const changed = Object.keys(patch).length;
  const summary = changed
    ? locale === 'pl' ? 'Sprawdź uzupełnione pola.' : 'Review the filled fields.'
    : locale === 'pl' ? 'Nie rozpoznano danych. Wypełnij pola poniżej.' : 'No details found. Fill in the fields below.';
  return { patch, summary, questions: questions.slice(0, 3) };
}
