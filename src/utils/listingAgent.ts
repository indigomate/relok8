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
  landlordPhone?: string;
  landlordEmail?: string;
  landlordEmailPending?: boolean;
  landlordApproved?: boolean;
  meldunekAllowed?: boolean;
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
  const facts = [
    input.roomType,
    input.squareMeters ? `${input.squareMeters} m²` : '',
    input.district,
    input.city,
  ].filter(Boolean);
  const sentence = pl
    ? `Oferta obejmuje ${facts.join(', ')}.`
    : `This listing is for a ${facts.join(', ')} home.`;
  const details = [
    input.isFurnished ? (pl ? 'Lokal jest umeblowany.' : 'The home is furnished.') : '',
    input.flatmatesCount ? (pl ? `W mieszkaniu mieszka ${input.flatmatesCount} współlokatorów.` : `There are ${input.flatmatesCount} flatmates in the home.`) : '',
    input.distanceToCampus ? (pl ? `Typowy dojazd do szkoły trwa około ${input.distanceToCampus} minut.` : `Typical travel time to school is about ${input.distanceToCampus} minutes.`) : '',
    input.billsMode === 'included' ? (pl ? 'Media są wliczone w podane warunki.' : 'Utilities are included in the stated terms.') : '',
  ].filter(Boolean);
  return [sentence, ...details].join(' ');
}

export function publicListingAddress(value: string) {
  return value
    .replace(/\s*(?:\/|#)\s*[A-Za-z0-9-]+\s*$/u, '')
    .replace(/\s+(?:apt\.?|apartment|unit|mieszkanie|lokal)\s*[A-Za-z0-9-]+\s*$/iu, '')
    .trim();
}

const CITIES = ['Warsaw', 'Kraków', 'Wrocław', 'Gdańsk', 'Lublin', 'Poznań'] as const;

function amountAfter(label: RegExp, text: string): string | undefined {
  const match = text.match(label);
  if (!match) return undefined;
  const value = match[1].replace(/\s/g, '').replace(',', '.');
  return /^\d+(?:\.\d+)?$/.test(value) ? String(Math.round(Number(value))) : undefined;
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
    const city = CITIES.find((candidate) => lower.includes(candidate.toLocaleLowerCase()) || (candidate === 'Warsaw' && lower.includes('warszawa')));
    if (city) patch.city = city;
    const district = text.match(/(?:district|dzielnica|in|w)\s+([\p{L}][\p{L} -]{2,40})(?:,|\.|\s+\d|$)/iu)
      || text.match(/^[^,]+,\s*([\p{L}][\p{L} -]{2,40}),/iu);
    if (district && !['the', 'a', 'an', 'mieście'].includes(district[1].trim().toLocaleLowerCase())) patch.district = district[1].trim();
    const address = text.match(/((?:ul\.?|al\.?|aleja|street|st\.?|road|rd\.?)\s+[\p{L}0-9 .'-]+\s+\d+[a-zA-Z]?(?:\s*\/\s*\d+)?)/iu);
    if (address) patch.address = address[1].trim();
    const distance = text.match(/(\d{1,3})\s*(?:min(?:ute)?s?|minut(?:y|ę)?|minutes?)/iu);
    if (distance) patch.distanceToCampus = distance[1];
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
    if (hasAny(lower, ['unfurnished', 'not furnished', 'nieumeblowan'])) patch.isFurnished = false;
    if (!patch.roomType) questions.push(locale === 'pl' ? 'Czy to pokój prywatny, studio, mieszkanie 1- czy 2-pokojowe?' : 'Is it a private room, studio, one-bedroom, or two-bedroom home?');
    if (!patch.squareMeters) questions.push(locale === 'pl' ? 'Jaki jest metraż w m²?' : 'What is the area in square metres?');
  }

  if (step === 'costs') {
    patch.monthlyRentPLN = amountAfter(/(?:rent|czynsz\s+najmu|najem)[^\d]{0,20}(\d[\d\s.,]{1,10})\s*(?:pln|zł)?/iu, text);
    patch.depositPLN = amountAfter(/(?:deposit|kaucj[aeę])[^\d]{0,20}(\d[\d\s.,]{1,10})\s*(?:pln|zł)?/iu, text);
    patch.czynszAdminPLN = amountAfter(/(?:admin(?:istration)?|administracyj|czynsz\s+adm)[^\d]{0,20}(\d[\d\s.,]{1,10})\s*(?:pln|zł)?/iu, text);
    patch.fixedBillsPLN = amountAfter(/(?:bills?|media|rachunki)[^\d]{0,20}(\d[\d\s.,]{1,10})\s*(?:pln|zł)?/iu, text);
    if (hasAny(lower, ['bills included', 'utilities included', 'media w cenie', 'rachunki w cenie'])) patch.billsMode = 'included';
    else if (patch.fixedBillsPLN) patch.billsMode = 'fixed';
    else if (hasAny(lower, ['by usage', 'according to usage', 'według zużycia'])) patch.billsMode = 'usage';
    const available = firstDate(text, /(?:available|move[- ]?in|dostępny|dostępna|od)[^\d]*(\d{1,4}[.\/-]\d{1,2}[.\/-]\d{2,4}|\d{4}-\d{2}-\d{2})/iu);
    const end = firstDate(text, /(?:lease ends?|end date|until|through|do|koniec umowy)[^\d]*(\d{1,4}[.\/-]\d{1,2}[.\/-]\d{2,4}|\d{4}-\d{2}-\d{2})/iu);
    if (available) patch.availableDate = available;
    if (end) patch.leaseEndDate = end;
    if (hasAny(lower, ['occupied', 'living here', 'mieszkam', 'zamieszkane'])) questions.push(locale === 'pl' ? 'Czy lokal jest obecnie zamieszkany, czy wolny?' : 'Is the home currently occupied or vacant?');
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
    if (hasAny(lower, ['discussed with landlord', 'landlord agrees', 'uzgodniłem', 'uzgodniłam', 'właściciel wie'])) patch.landlordApproved = true;
    if (hasAny(lower, ['meldunek allowed', 'registration allowed', 'meldunek dozwolony'])) patch.meldunekAllowed = true;
    if (!patch.landlordPhone) questions.push(locale === 'pl' ? 'Jaki jest prywatny numer telefonu właściciela?' : 'What is the landlord’s private phone number?');
    if (!patch.landlordEmail && !patch.landlordEmailPending) questions.push(locale === 'pl' ? 'Jaki jest e-mail właściciela? Możesz dodać go później.' : 'What is the landlord’s email? You can add it later.');
  }

  const changed = Object.keys(patch).length;
  const summary = changed
    ? locale === 'pl'
      ? `Onlo znalazł ${changed} ${changed === 1 ? 'informację' : 'informacje'} do sprawdzenia. Nic nie zostanie opublikowane bez Twojego potwierdzenia.`
      : `Onlo found ${changed} detail${changed === 1 ? '' : 's'} to review. Nothing will be published without your confirmation.`
    : locale === 'pl'
      ? 'Nie znalazłem jednoznacznych danych. Użyj krótkiego opisu albo przejdź do ręcznego uzupełnienia.'
      : 'I could not find clear details yet. Try a short description or use the manual fields.';
  return { patch, summary, questions: questions.slice(0, 3) };
}
