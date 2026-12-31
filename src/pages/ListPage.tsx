import { timingLabels, isDateOnly } from '../utils/leaseTiming';
import {
  billsLabel, draftStore, emptyListingDraft, knownMonthlyCost, listingIssues, normalizeLandlordEmail,
  normalizeLandlordPhone, restoreListingDraft, type ListingDraft,
} from '../utils/listingFlow';
import { Button, Checkbox, FormField, Input, Select, Textarea } from '../components/ui';
import React, { useState, useEffect, useRef } from 'react';
import { useAuth } from '@clerk/react';
import { ArrowLeft, ArrowRight, CheckCircle2, Home, ShieldCheck } from 'lucide-react';
import { Listing } from '../types';
import { SupportedLocale, formatDate, formatPLN } from '../utils/formatters';
import { navigateTo } from '../utils/router';
import { PhotoUploader } from '../components/PhotoUploader';
import { normalizeSchoolDistance } from '../utils/schoolDistance';
import { WorkflowStepper } from '../components/WorkflowStepper';
import { ListingAgentStep } from '../components/ListingAgentStep';
import { buildListingDescription, listingCities, publicListingAddress, roomTypes } from '../utils/listingAgent';
import type { ListingAgentPatch } from '../utils/listingAgent';

interface ListPageProps {
  hasHome?: boolean;
  onBack: () => void;
  onSubmitListing: (newListing: Listing) => Promise<Listing>;
  onRequireLogin: (mode: 'signup' | 'signin') => void;
  locale?: SupportedLocale;
  currentUser: { id: string; name?: string; email?: string } | null;
}

export function ListPage({ currentUser, hasHome, locale = 'en', onRequireLogin, ...props }: ListPageProps) {
  const [publishingUser, setPublishingUser] = useState<string>();
  const { isLoaded, isSignedIn, userId } = useAuth();
  const pl = locale === 'pl';
  // Never mount the draft reader or photo uploader until the profile matches the session.
  if (!isLoaded || (isSignedIn && (!currentUser || currentUser.id !== userId))) {
    return <main role="status" className="p-8">{pl ? 'Ładowanie konta…' : 'Loading account…'}</main>;
  }
  if (!isSignedIn || !currentUser) {
    return (
      <main className="mx-auto w-full max-w-lg flex-1 px-6 py-16 text-center">
        <Home aria-hidden="true" className="mx-auto mb-4 h-8 w-8 text-indigo-600" />
        <h1 className="text-2xl font-bold tracking-tight">{pl ? 'Dodaj ogłoszenie' : 'List your place'}</h1>
        <p className="mt-3 text-slate-600">
          {pl ? 'Załóż konto, aby przygotować ogłoszenie i zarządzać nim w zakładce Moje miejsce.'
            : 'Create an account to start your listing and manage it in My Place.'}
        </p>
        <div className="mt-6 flex flex-wrap justify-center gap-3">
          <button type="button" onClick={() => onRequireLogin('signup')} className="min-h-11 rounded-xl bg-indigo-600 px-5 font-semibold text-white hover:bg-indigo-700">
            {pl ? 'Załóż konto' : 'Sign up'}
          </button>
          <button type="button" onClick={() => onRequireLogin('signin')} className="min-h-11 rounded-xl border border-slate-200 px-5 font-semibold text-slate-700 hover:bg-slate-50">
            {pl ? 'Zaloguj się' : 'Sign in'}
          </button>
        </div>
      </main>
    );
  }
  if (hasHome === undefined) return <main className="p-8" role="status">{pl ? 'Sprawdzanie lokalu…' : 'Checking your home…'}</main>;
  if (hasHome && publishingUser !== userId) return (
    <main className="mx-auto max-w-lg flex-1 p-8 text-center space-y-5">
      <h1 className="text-2xl font-bold">{pl ? 'Masz już dodany lokal' : 'Your home is already in My Place'}</h1>
      <p>{pl ? 'Możesz mieć tylko jeden lokal naraz.' : 'You can list one home at a time.'}</p>
      <Button onClick={() => navigateTo(pl ? '/pl/place' : '/place')}>{pl ? 'Moje miejsce' : 'Manage my home'}</Button>
    </main>
  );
  return <ListingForm key={userId} {...props} locale={locale} currentUser={currentUser} onSubmitListing={async listing => {
    setPublishingUser(userId);
    try { return await props.onSubmitListing(listing); }
    catch (error) { setPublishingUser(undefined); throw error; }
  }} />;
}

type ListingFormProps = Omit<ListPageProps, 'onRequireLogin' | 'currentUser'> & {
  currentUser: NonNullable<ListPageProps['currentUser']>;
};

type TextField = {
  [K in keyof ListingDraft]: ListingDraft[K] extends string ? K : never
}[keyof ListingDraft];

const ListingForm: React.FC<ListingFormProps> = ({
  onBack,
  onSubmitListing,
  locale = 'en',
  currentUser
}) => {
  const [step, setStep] = useState(1);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isSuccess, setIsSuccess] = useState(false);

  const pl = locale === 'pl';
  const [draft, setDraft] = useState(emptyListingDraft);
  const [ownHome, setOwnHome] = useState(false);
  const [reviewed, setReviewed] = useState(false);
  const [publishedId, setPublishedId] = useState('');
  const [busy, setBusy] = useState(false);
  const [draftReady, setDraftReady] = useState(false);
  const [draftStatus, setDraftStatus] = useState('');
  const [draftSaveFailed, setDraftSaveFailed] = useState(false);
  const [draftSaveAttempt, setDraftSaveAttempt] = useState(0);
  const [submitError, setSubmitError] = useState('');
  const [attempted, setAttempted] = useState(false);
  const [touched, setTouched] = useState<string[]>([]);
  const formRef = useRef<HTMLFormElement>(null);
  const draftKey = currentUser.id;

  const {
    title, city, district, address, distanceToCampus, roomType, squareMeters, flatmatesCount,
    isFurnished, monthlyRentPLN, czynszAdminPLN, depositPLN, billsMode, fixedBillsPLN, occupancyStatus,
    availableDate, leaseEndDate, photos, listingDescription, landlordName, landlordApproved,
    landlordPhone, landlordEmail, landlordEmailPending, meldunekAllowed, reasonForLeaving,
  } = draft;
  const timing = timingLabels(occupancyStatus || undefined, locale);
  const monthlyTotal = knownMonthlyCost({
    monthlyRentPLN: Number(monthlyRentPLN), czynszAdminPLN: Number(czynszAdminPLN),
    billsMode, fixedBillsPLN: Number(fixedBillsPLN),
  });
  const utilityCost = billsMode === 'fixed'
    ? (Number(fixedBillsPLN) > 0 ? formatPLN(Number(fixedBillsPLN), locale) : '—')
    : billsLabel(billsMode, undefined, locale);
  const publicAddress = publicListingAddress(address);
  const issues = listingIssues(draft, pl);
  const currentIssue = issues.find(issue => issue.step === step);
  const stepComplete = (n: number) => !issues.length || n < issues[0].step;
  const stepTitle = pl
    ? ['Gdzie jest lokal?', 'Co wynajmujesz?', 'Warunki najmu', 'Przygotuj ogłoszenie']
    : ['Where is your place?', 'What are you listing?', 'Lease terms', 'Finish your listing'];
  const labels = pl ? ['Pokój prywatny', 'Kawalerka', '1 sypialnia', '2 sypialnie'] : roomTypes;

  useEffect(() => {
    let active = true;
    draftStore('read', draftKey).then(saved => {
      if (active && saved) setDraft(restoreListingDraft(saved));
    }).catch(() => {
      if (active) setDraftStatus(pl ? 'Szkic niedostępny. Nie zamykaj strony.' : 'Draft unavailable. Keep this page open.');
    }).finally(() => { if (active) setDraftReady(true); });
    return () => { active = false; };
  }, [draftKey]);

  useEffect(() => {
    if (!draftReady || isSuccess) return;
    let active = true;
    draftStore('write', draftKey, draft).then(() => {
      if (active) {
        setDraftSaveFailed(false);
        setDraftStatus(pl ? 'Szkic zapisany na tym urządzeniu.' : 'Draft saved on this device.');
      }
    }).catch(() => {
      if (active) {
        setDraftSaveFailed(true);
        setDraftStatus(pl ? 'Nie zapisano szkicu.' : 'Could not save draft.');
      }
    });
    return () => { active = false; };
  }, [draft, draftKey, draftReady, isSuccess, pl, draftSaveAttempt]);

  function update(patch: Partial<ListingDraft>) {
    setDraft(previous => ({ ...previous, ...patch }));
    setReviewed(false);
    setOwnHome(false);
    setSubmitError('');
  }

  function applyDetails(patch: ListingAgentPatch) {
    update(patch.landlordEmail ? { ...patch, landlordEmailPending: false } : patch);
  }

  function focus(id: string) {
    requestAnimationFrame(() => {
      const field = formRef.current?.querySelector<HTMLElement>('#' + id);
      field?.focus({ preventScroll: true });
      field?.scrollIntoView({ block: 'center' });
    });
  }

  function goToStep(next: number) {
    if (!draftReady || isSubmitting || busy) return;
    const invalid = next > step && issues.find(issue => issue.step < next);
    setSubmitError('');
    setReviewed(false);
    setOwnHome(false);
    setAttempted(Boolean(invalid));
    setTouched([]);
    if (invalid) {
      setStep(invalid.step);
      focus('listing-' + invalid.field);
    } else if (next === 5) {
      setReviewed(true);
      focus('listing-review');
    } else {
      setStep(next);
      focus('listing-step-title');
    }
  }

  function errorFor(field: keyof ListingDraft) {
    return attempted || touched.includes(field) ? issues.find(issue => issue.field === field)?.message : undefined;
  }

  function field(name: keyof ListingDraft, label: string) {
    return { htmlFor: 'listing-' + name, label, error: errorFor(name) };
  }

  function control(name: TextField, decimal = false) {
    return {
      id: 'listing-' + name,
      value: draft[name],
      onBlur: () => setTouched(previous => previous.includes(name) ? previous : [...previous, name]),
      onChange: (event: React.ChangeEvent<HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement>) => {
        const value = event.target.value;
        update({ [name]: decimal ? value.replace(',', '.') : value });
      },
    };
  }

  function amount(name: 'monthlyRentPLN' | 'depositPLN' | 'czynszAdminPLN' | 'fixedBillsPLN', label: string) {
    return (
      <FormField {...field(name, label)}>
        <Input {...control(name, true)} required inputMode="decimal" trailingAddon="PLN" placeholder="0.00" />
      </FormField>
    );
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (isSubmitting || !draftReady || busy) return;
    if (!reviewed) {
      goToStep(step + 1);
      return;
    }
    if (step !== 4 || issues.length) {
      goToStep(5);
      return;
    }
    // The final confirmation has its own button. A form submit from another control cannot publish.
    const submitter = (e.nativeEvent as SubmitEvent).submitter;
    if (!ownHome || submitter?.id !== 'listing-publish') return;
    setSubmitError('');
    setIsSubmitting(true);

    const created: Listing = {
      id: `rel-${city.substring(0, 3).toLowerCase()}-${Date.now().toString().slice(-4)}`,
      type: 'lease_takeover',
      title: title ? title.slice(0, 50) : `${roomType} in ${district || city}`,
      city,
      district: district.trim(),
      address: publicAddress,
      roomType,
      monthlyRentPLN: Number(monthlyRentPLN),
      czynszAdminPLN: Number(czynszAdminPLN),
      billsIncluded: billsMode === "included",
      billsMode: billsMode || undefined,
      fixedBillsPLN: billsMode === "fixed" ? Number(fixedBillsPLN) : undefined,
      depositPLN: Number(depositPLN),
      occupancyStatus: occupancyStatus || undefined,
      availableDate,
      leaseEndDate,
      remainingMonths: Math.max(0,Math.round((Date.parse(leaseEndDate)-Date.parse(availableDate))/2629800000)),
      images: photos,
      squareMeters: Number(squareMeters),
      isFurnished,
      flatmatesCount: roomType === 'Private room' ? Number(flatmatesCount) || 0 : 0,
      distanceToCampus: normalizeSchoolDistance(distanceToCampus),
      meldunekAllowed,
      landlordApproved: false,
      landlordName,
      landlordContactEmail: landlordEmailPending ? undefined : normalizeLandlordEmail(landlordEmail),
      landlordEmailPending,
      landlordContactPhone: normalizeLandlordPhone(landlordPhone),
      likesCount: 0,
      currentTenant: {
        name: currentUser.name || 'Departing Tenant',
        nationality: 'Tenant',
        role: 'Departing Tenant',
        avatar: '',
        verifiedDocs: [],
        reasonForLeaving,
        joinedYear: '2026'
      },
      amenities: [],
      universitiesNearby: [],
      transitNearby: '',
      description: listingDescription.trim() || reasonForLeaving.trim(),
      depositSettlementType: 'P2P Direct Clearing',
      czynszIncluded: false,
      floor: ''
    };

    (created as any).userId = currentUser.id;
    if (currentUser.email) {
      (created as any).ownerEmail = currentUser.email;
    }


    try {
      const published = await onSubmitListing(created);
      setPublishedId(published.id);
      setIsSuccess(true);
      await draftStore('delete', draftKey).catch(() => {});
      try { const mine=JSON.parse(localStorage.getItem('r8_my_listing_ids')||'[]');localStorage.setItem('r8_my_listing_ids',JSON.stringify([published.id,...mine.filter((id:string)=>id!==published.id)])); } catch {}
    } catch (error: any) {
      setSubmitError(error.message || (pl ? 'Spróbuj opublikować ponownie.' : 'Publishing failed. Please try again.'));
      focus('listing-error');
    } finally { setIsSubmitting(false); }
  };

  return (
    <div className="bg-slate-50 text-slate-900 pb-4 text-left font-sans">
      <div className="r8-motion-page max-w-[900px] mx-auto px-4 sm:px-6 pt-4 sm:pt-8 space-y-6 sm:space-y-8">
        
        {/* Breadcrumb / Back button */}
        <div className="flex items-center gap-2 text-xs text-slate-500">
          <button
            type="button"
            onClick={onBack}
            className="inline-flex items-center gap-1.5 font-semibold text-indigo-600 hover:text-indigo-800 transition-colors cursor-pointer"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            <span>{locale === 'pl' ? 'Wróć do ogłoszeń' : 'Back to rooms'}</span>
          </button>
          <span>/</span>
          <span className="text-slate-700 font-medium">{locale === 'pl' ? 'Dodaj ogłoszenie' : 'List your place'}</span>
        </div>

        {/* Hero Section */}
        <div className="space-y-2.5 sm:space-y-3">
          <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-indigo-50 border border-indigo-200 text-indigo-700 text-xs font-bold uppercase tracking-wider">
            <ShieldCheck className="w-3.5 h-3.5 text-indigo-600" />
            <span>{locale === 'pl' ? 'Cesja bez prowizji · 0 zł opłat' : 'Zero Broker Fees · Free Listing'}</span>
          </div>

          <h1 className="text-2xl sm:text-4xl font-extrabold text-slate-900 tracking-tight leading-tight">
            {locale === 'pl' ? 'Przekaż swój pokój lub mieszkanie innemu najemcy' : 'List your room and find a replacement tenant'}
          </h1>
          <p className="text-xs sm:text-base text-slate-600 leading-relaxed max-w-2xl">
            {locale === 'pl'
              ? 'Wyprowadzasz się przed końcem umowy? Znajdź nowego najemcę, uzyskaj zgodę właściciela i ustal rozliczenie kaucji.'
              : 'Moving out early? Find a replacement tenant, ask your landlord to approve the change, and agree deposit arrangements directly.'}
          </p>
        </div>

        {isSuccess ? (
          /* Success Screen */
          <div className="bg-white rounded-3xl border border-slate-200 p-8 sm:p-12 text-center space-y-6 shadow-sm">
            <div className="w-16 h-16 rounded-2xl bg-emerald-50 text-emerald-600 border border-emerald-200 flex items-center justify-center mx-auto">
              <CheckCircle2 className="w-8 h-8" />
            </div>
            <div className="space-y-2">
              <h2 className="text-2xl font-bold text-slate-900">
                {locale === 'pl' ? 'Twoje ogłoszenie jest już aktywne!' : 'Your listing is live on Relok8!'}
              </h2>
              <p className="text-sm text-slate-600 max-w-md mx-auto">
                {locale === 'pl'
                  ? 'Zainteresowani studenci i ekspaci mogą teraz przeglądać Twoją ofertę i wysyłać zapytania o przejęcie umowy.'
                  : 'Local and international renters searching in your city can now contact you to arrange viewings and coordinate the lease takeover.'}
              </p>
            </div>
            <div className="flex flex-col sm:flex-row items-center justify-center gap-3 pt-4">
              <button
                type="button"
                onClick={() => navigateTo((locale === 'pl' ? '/pl' : '') + '/listing/' + publishedId)}
                className="w-full sm:w-auto px-6 py-3 rounded-xl bg-slate-900 text-white text-xs font-bold hover:bg-slate-800 transition-colors cursor-pointer"
              >
                {locale === 'pl' ? 'Zobacz ogłoszenie' : 'View listing'}
              </button>
              <button
                type="button"
                onClick={() => navigateTo(locale === 'pl' ? '/pl/place' : '/place')}
                className="w-full sm:w-auto px-6 py-3 rounded-xl bg-indigo-50 text-indigo-700 border border-indigo-200 text-xs font-bold hover:bg-indigo-100 transition-colors cursor-pointer"
              >
                {locale === 'pl' ? 'Zarządzaj swoim miejscem' : 'Manage My Place'}
              </button>
            </div>
          </div>
        ) : (
          /* Stepped Intake Form */
          <form noValidate ref={formRef} onSubmit={handleSubmit} className="r8-listing-form bg-white rounded-2xl sm:rounded-3xl border border-slate-200 p-4 sm:p-8 space-y-6 sm:space-y-8 shadow-xs">
            
            <div className="space-y-3" aria-label={locale === 'pl' ? 'Postęp tworzenia ogłoszenia' : 'Listing progress'}>
              <div className="flex flex-wrap items-center justify-between gap-2">
                <p className="text-sm font-bold text-slate-900" aria-live="polite">{locale === 'pl' ? `Krok ${step} z 4` : `Step ${step} of 4`}</p>
                <div className="flex items-center gap-2 flex-wrap">
                  <p role="status" className="text-xs text-slate-500">{draftStatus || (draftReady ? (locale === 'pl' ? 'Szkic zapisuje się na tym urządzeniu.' : 'Your draft is saved on this device.') : (locale === 'pl' ? 'Wczytywanie szkicu…' : 'Restoring your draft…'))}</p>
                  {draftSaveFailed && (
                    <button
                      type="button"
                      onClick={() => {
                        setDraftStatus(locale === 'pl' ? 'Zapisywanie szkicu…' : 'Saving draft…');
                        setDraftSaveAttempt((attempt) => attempt + 1);
                      }}
                      className="min-h-9 rounded-lg border border-slate-200 bg-white px-3 text-xs font-semibold text-slate-700 hover:bg-slate-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-600"
                    >
                      {locale === 'pl' ? 'Spróbuj ponownie' : 'Retry save'}
                    </button>
                  )}
                </div>
              </div>
              <WorkflowStepper
                label={locale === 'pl' ? 'Etapy tworzenia ogłoszenia' : 'Listing creation steps'}
                steps={[
                  { title: locale === 'pl' ? 'Lokalizacja' : 'Location', description: locale === 'pl' ? 'Miasto i okolica' : 'City and district' },
                  { title: locale === 'pl' ? 'Szczegóły lokalu' : 'Room details', description: locale === 'pl' ? 'Typ, metraż, wyposażenie' : 'Type, size, features' },
                  { title: locale === 'pl' ? 'Koszty i daty' : 'Costs and dates', description: locale === 'pl' ? 'Czynsz i terminy' : 'Rent and timeline' },
                  { title: locale === 'pl' ? 'Zdjęcia i zgody' : 'Photos and consent', description: locale === 'pl' ? 'Gotowość do publikacji' : 'Ready to publish' },
                ]}
                activeStep={step - 1}
                completed={[1, 2, 3, 4].map(stepComplete)}
                onStepChange={(next) => goToStep(next + 1)}
                compact
                statusLabel={(_index, complete, active) => active
                  ? (locale === 'pl' ? 'Bieżący krok' : 'Current step')
                  : complete
                    ? (locale === 'pl' ? 'Uzupełniono' : 'Complete')
                    : (locale === 'pl' ? 'Następny krok' : 'Next up')}
              />
            </div>
            <fieldset disabled={!draftReady || isSubmitting} className="min-w-0 space-y-6 sm:space-y-7"
              aria-labelledby={reviewed ? 'listing-review' : 'listing-step-title'}>
              {!reviewed && (
                <ListingAgentStep
                  step={(['location', 'details', 'costs', 'photos'] as const)[step - 1]}
                  locale={locale}
                  title={stepTitle[step - 1]}
                  missing={currentIssue && !errorFor(currentIssue.field) ? currentIssue.message : undefined}
                  onApply={applyDetails}
                  busy={busy}
                  onBusyChange={setBusy}
                />
              )}

              {step === 1 && (
                <fieldset disabled={busy} className="grid min-w-0 grid-cols-1 gap-5 sm:grid-cols-2">
                  <FormField {...field('city', pl ? 'Miasto' : 'City')}>
                    <Select {...control('city')} required autoComplete="address-level2">
                      <option value="" disabled>{pl ? 'Wybierz miasto' : 'Select city'}</option>
                      {listingCities.map(name => <option key={name} value={name}>{pl && name === 'Warsaw' ? 'Warszawa' : name}</option>)}
                    </Select>
                  </FormField>
                  <FormField {...field('district', pl ? 'Dzielnica' : 'District')}>
                    <Input {...control('district')} required placeholder={pl ? 'Np. Mokotów' : 'e.g. Mokotów'} />
                  </FormField>
                  <FormField {...field('address', pl ? 'Ulica i numer budynku' : 'Street address')}
                    hint={publicAddress
                      ? (pl ? 'Widoczne w ogłoszeniu: ' : 'Shown on listing: ') + publicAddress
                      : pl ? 'Numer mieszkania pozostaje prywatny.' : 'Your apartment number stays private.'}>
                    <Input {...control('address')} required autoComplete="address-line1" maxLength={500}
                      placeholder={pl ? 'Np. Puławska 42' : 'e.g. Puławska 42'} />
                  </FormField>
                  <FormField {...field('distanceToCampus', pl ? 'Dojazd do szkoły (opcjonalnie)' : 'Travel time to school (optional)')}>
                    <Input {...control('distanceToCampus')} inputMode="numeric" trailingAddon="min" placeholder={pl ? 'Np. 30' : 'e.g. 30'} />
                  </FormField>
                </fieldset>
              )}

              {step === 2 && (
                <div className="grid grid-cols-1 gap-5 sm:grid-cols-2">
                  <FormField {...field('roomType', pl ? 'Typ lokalu' : 'Property type')}>
                    <Select {...control('roomType')} required>
                      <option disabled value="">{pl ? 'Wybierz typ' : 'Select type'}</option>
                      {roomTypes.map((type, i) => <option key={type} value={type}>{labels[i]}</option>)}
                    </Select>
                  </FormField>
                  <FormField {...field('squareMeters', pl ? 'Powierzchnia' : 'Floor area')}>
                    <Input {...control('squareMeters', true)} required inputMode="decimal" trailingAddon="m²" placeholder={pl ? 'Np. 24' : 'e.g. 24'} />
                  </FormField>
                  {roomType === 'Private room' && (
                    <FormField {...field('flatmatesCount', pl ? 'Liczba współlokatorów (opcjonalnie)' : 'Flatmates (optional)')}>
                      <Input {...control('flatmatesCount')} inputMode="numeric" placeholder={pl ? 'Np. 2' : 'e.g. 2'} />
                    </FormField>
                  )}
                  <Checkbox id="furnishedCheck" className="self-end" label={pl ? 'W pełni umeblowane' : 'Fully furnished'}
                    checked={isFurnished} onChange={event => update({ isFurnished: event.target.checked })} />
                </div>
              )}

              {step === 3 && (
                <div className="space-y-6">
                  <div className="grid grid-cols-1 gap-5 sm:grid-cols-2">
                    {amount('monthlyRentPLN', pl ? 'Miesięczny najem' : 'Monthly rent')}
                    {amount('czynszAdminPLN', pl ? 'Czynsz administracyjny' : 'Monthly administration fee')}
                    {amount('depositPLN', pl ? 'Kaucja' : 'Security deposit')}
                    <FormField {...field('billsMode', pl ? 'Media (opcjonalnie)' : 'Utilities (optional)')}>
                      <Select {...control('billsMode')}>
                        <option value="">{pl ? 'Do ustalenia' : 'To be confirmed'}</option>
                        <option value="included">{pl ? 'W cenie' : 'Included'}</option>
                        <option value="fixed">{pl ? 'Stała kwota miesięczna' : 'Fixed monthly amount'}</option>
                        <option value="usage">{pl ? 'Według zużycia' : 'Based on usage'}</option>
                      </Select>
                    </FormField>
                    {billsMode === 'fixed' && amount('fixedBillsPLN', pl ? 'Miesięczny koszt mediów' : 'Monthly utilities')}
                  </div>
                  <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl bg-slate-50 p-4 text-sm">
                    <div>
                      <p className="font-semibold">{pl ? 'Stałe opłaty miesięczne' : 'Monthly fixed costs'}</p>
                      {billsMode !== 'fixed' && <p className="mt-1 text-xs text-slate-600">{utilityCost}</p>}
                    </div>
                    <strong className="text-lg tabular-nums">
                      {issues.some(issue => ['monthlyRentPLN', 'czynszAdminPLN', 'fixedBillsPLN'].includes(issue.field)) ? '—' : formatPLN(monthlyTotal, locale)}
                    </strong>
                  </div>
                  <FormField {...field('occupancyStatus', pl ? 'Stan zamieszkania' : 'Current occupancy')}>
                    <Select {...control('occupancyStatus')} required>
                      <option value="" disabled>{pl ? 'Wybierz stan' : 'Select occupancy'}</option>
                      <option value="occupied">{pl ? 'Zamieszkane' : 'Occupied'}</option>
                      <option value="vacant">{pl ? 'Wolne' : 'Vacant'}</option>
                    </Select>
                  </FormField>
                  <div className="grid grid-cols-1 gap-5 sm:grid-cols-2">
                    <FormField {...field('availableDate', timing.date)} className="min-w-0">
                      <Input {...control('availableDate')} type="date" required className="min-w-0" />
                    </FormField>
                    <FormField {...field('leaseEndDate', timing.end)} className="min-w-0">
                      <Input {...control('leaseEndDate')} required type="date" className="min-w-0"
                        min={isDateOnly(availableDate) && availableDate < '9999-12-31'
                          ? new Date(Date.parse(availableDate + 'T00:00:00Z') + 86400000).toISOString().slice(0, 10) : undefined} />
                    </FormField>
                  </div>
                </div>
              )}

              {step === 4 && !reviewed && (
                <>
                  <section id="listing-photos" tabIndex={-1} aria-label={pl ? 'Zdjęcia' : 'Photos'} className="space-y-3">
                    <PhotoUploader photos={photos} onChange={photos => update({ photos })} maxPhotos={8} locale={locale} onBusyChange={setBusy} />
                    {errorFor('photos') && <p role="alert" className="text-sm text-rose-700">{errorFor('photos')}</p>}
                  </section>
                  <div className="space-y-2">
                    <div className="flex flex-wrap items-center justify-between gap-x-3">
                      <label htmlFor="listing-listingDescription" className="text-sm font-semibold">
                        {pl ? 'Opis (opcjonalnie)' : 'Description (optional)'}
                      </label>
                      {!listingDescription.trim() && (
                        <button type="button" className="min-h-11 text-sm font-semibold text-indigo-700 hover:underline"
                          onClick={() => update({ listingDescription: buildListingDescription({
                            ...draft, locale: pl ? 'pl' : 'en', flatmatesCount: roomType === 'Private room' ? flatmatesCount : '',
                          }) })}>
                          {pl ? 'Utwórz z danych' : 'Draft from details'}
                        </button>
                      )}
                    </div>
                    <Textarea {...control('listingDescription')} maxLength={10000} rows={4} />
                  </div>
                  <section className="space-y-4 border-t border-slate-200 pt-6">
                    <h3 className="font-bold">{pl ? 'Dane właściciela (prywatne)' : 'Landlord contact (private)'}</h3>
                    <div className="grid grid-cols-1 gap-5 sm:grid-cols-2">
                      <FormField {...field('landlordPhone', pl ? 'Telefon właściciela' : 'Landlord phone')}>
                        <Input {...control('landlordPhone')} autoComplete="off" type="tel" required placeholder="+48 123 456 789" />
                      </FormField>
                      <FormField {...field('landlordEmail', pl ? 'E-mail właściciela' : 'Landlord email')}>
                        <Input {...control('landlordEmail')} value={landlordEmailPending ? '' : landlordEmail} autoComplete="off" type="email" placeholder="name@example.com"
                          required={!landlordEmailPending} disabled={landlordEmailPending} />
                      </FormField>
                    </div>
                    <div className="space-y-2">
                      <Checkbox checked={landlordEmailPending} onChange={event => update({ landlordEmailPending: event.target.checked })}
                        label={pl ? 'Dodam e-mail później' : 'I’ll add the email later'}
                        description={landlordEmailPending ? (pl ? 'Przypomnimy Ci o tym.' : 'We’ll send you a reminder.') : undefined} />
                      <Checkbox checked={landlordApproved} onChange={event => update({ landlordApproved: event.target.checked })}
                        label={pl ? 'Zmiana najemcy została omówiona z właścicielem.' : 'I’ve discussed the takeover with my landlord.'} />
                      <Checkbox checked={meldunekAllowed} onChange={event => update({ meldunekAllowed: event.target.checked })}
                        label={pl ? 'Właściciel zezwala na meldunek.' : 'The landlord allows address registration (meldunek).'} />
                    </div>
                  </section>
                </>
              )}

              {reviewed && (
                <section className="space-y-5 wrap-anywhere">
                  <h2 tabIndex={-1} id="listing-review" className="text-xl font-bold tracking-tight outline-none">
                    {pl ? 'Sprawdź ogłoszenie' : 'Review your listing'}
                  </h2>
                  <div className="flex flex-wrap items-center gap-4">
                    <img src={photos[0]} className="h-24 w-32 rounded-xl object-cover" alt={pl ? 'Zdjęcie główne' : 'Cover photo'} />
                    <div className="space-y-1">
                      <h3 className="font-bold">{labels[roomTypes.findIndex(type => type === roomType)]} · {squareMeters} m²</h3>
                      <p className="text-sm">{publicAddress}, {district}, {city}</p>
                      <p className="text-sm text-slate-600">{timing.occupancy}</p>
                    </div>
                  </div>
                  {listingDescription && <p className="whitespace-pre-line text-sm text-slate-700">{listingDescription}</p>}
                  <dl className="divide-y divide-slate-100 border-y border-slate-200 text-sm">
                    {[
                      [pl ? 'Najem' : 'Rent', formatPLN(Number(monthlyRentPLN), locale)],
                      [pl ? 'Administracja' : 'Administration', formatPLN(Number(czynszAdminPLN), locale)],
                      [pl ? 'Media' : 'Utilities', utilityCost],
                      [pl ? 'Stałe opłaty miesięczne' : 'Monthly fixed costs', formatPLN(monthlyTotal, locale)],
                      [pl ? 'Kaucja' : 'Deposit', formatPLN(Number(depositPLN), locale)],
                      [timing.date, formatDate(availableDate, locale)],
                      [timing.end, formatDate(leaseEndDate, locale)],
                    ].map(([label, value]) => (
                      <div key={label} className="flex flex-wrap justify-between gap-x-4 gap-y-1 py-3">
                        <dt className="text-slate-600">{label}</dt>
                        <dd className="font-semibold tabular-nums">{value}</dd>
                      </div>
                    ))}
                  </dl>
                  <p className="text-xs leading-5 text-slate-600">{timing.notice}</p>
                  <Checkbox checked={ownHome} onChange={event => setOwnHome(event.target.checked)}
                    label={pl ? 'Potwierdzam, że wynajmuję ten lokal i mam prawo go ogłosić.' : 'I confirm I rent this home and have permission to list it.'} />
                  <div className="rounded-xl bg-slate-50 p-4 text-sm">
                    <h3 className="font-semibold">{pl ? 'Dane właściciela (prywatne)' : 'Landlord contact (private)'}</h3>
                    <p className="my-1">{normalizeLandlordPhone(landlordPhone)}</p>
                    <p>{landlordEmailPending
                      ? (pl ? 'Przypomnimy Ci o dodaniu e-maila.' : 'We’ll remind you to add the landlord’s email.')
                      : (pl ? 'Po publikacji wyślemy prośbę o zgodę na ' : 'Publishing sends an approval request to ') + normalizeLandlordEmail(landlordEmail)}</p>
                  </div>
                </section>
              )}

              {submitError && <p id="listing-error" tabIndex={-1} role="alert" className="text-sm text-rose-700">{submitError}</p>}
              <div className="flex flex-wrap items-center justify-between gap-3 border-t border-slate-200 pt-5">
                {step > 1 && (
                  <Button variant="ghost" className="max-sm:px-2!" disabled={busy} onClick={() => goToStep(reviewed ? 4 : step - 1)}
                    leadingIcon={<ArrowLeft size={16} />}>
                    {reviewed ? (pl ? 'Edytuj' : 'Edit') : (pl ? 'Wstecz' : 'Back')}
                  </Button>
                )}
                <Button key={reviewed ? 'publish' : 'continue'} className={step === 1 ? 'ml-auto w-full sm:w-auto sm:min-w-36' : 'ml-auto flex-1 max-sm:px-2! sm:flex-none sm:min-w-36'} variant="dark"
                  id={reviewed ? 'listing-publish' : undefined} type="submit" disabled={busy || (reviewed && !ownHome)} loading={isSubmitting} loadingText={pl ? 'Publikowanie…' : 'Publishing…'}
                  trailingIcon={!reviewed && <ArrowRight size={16} />}>
                  {reviewed
                    ? landlordEmailPending ? (pl ? 'Opublikuj' : 'Publish listing') : (pl ? 'Opublikuj i zaproś' : 'Publish and invite')
                    : step === 4 ? (pl ? 'Sprawdź ogłoszenie' : 'Review listing') : (pl ? 'Dalej' : 'Continue')}
                </Button>
              </div>
            </fieldset>
          </form>
        )}

      </div>
    </div>
  );
};
