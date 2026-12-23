import { timingLabels, isDateOnly } from '../utils/leaseTiming';
import {invalidListingStep, draftStore, normalizeLandlordPhone, normalizeLandlordEmail, knownMonthlyCost, billsLabel} from '../utils/listingFlow';
import React, { useState, useEffect, useRef } from 'react';
import { useAuth } from '@clerk/react';
import { ArrowLeft, CheckCircle2, UploadCloud, MapPin, Home, DollarSign, Shield, ShieldCheck, AlertCircle } from 'lucide-react';
import { Listing } from '../types';
import { SupportedLocale, formatPLN } from '../utils/formatters';
import { navigateTo } from '../utils/router';
import { PhotoUploader } from '../components/PhotoUploader';
import { normalizeSchoolDistance, schoolDistanceMinutes } from '../utils/schoolDistance';
import { WorkflowStepper } from '../components/WorkflowStepper';
import { ListingAgentStep } from '../components/ListingAgentStep';
import { buildListingDescription, extractListingDraft, publicListingAddress } from '../utils/listingAgent';
import type { ListingAgentPatch } from '../utils/listingAgent';

interface ListPageProps {
  onBack: () => void;
  onSubmitListing: (newListing: Listing) => Promise<Listing>;
  onRequireLogin: (mode: 'signup' | 'signin') => void;
  locale?: SupportedLocale;
  currentUser: { id: string; name?: string; email?: string } | null;
}

export function ListPage({ currentUser, locale = 'en', onRequireLogin, ...props }: ListPageProps) {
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
  return <ListingForm key={userId} {...props} locale={locale} currentUser={currentUser} />;
}

type ListingFormProps = Omit<ListPageProps, 'onRequireLogin' | 'currentUser'> & {
  currentUser: NonNullable<ListPageProps['currentUser']>;
};

const ListingForm: React.FC<ListingFormProps> = ({
  onBack,
  onSubmitListing,
  locale = 'en',
  currentUser
}) => {
  const [step, setStep] = useState(1);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isSuccess, setIsSuccess] = useState(false);

  // Form State - start empty with placeholders (first number is never fixed)
  const [title, setTitle] = useState('');
  const [city, setCity] = useState<'Kraków' | 'Warsaw' | 'Wrocław' | 'Gdańsk' | 'Lublin' | 'Poznań'>('Warsaw');
  const [district, setDistrict] = useState('');
  const [address, setAddress] = useState('');
  const [roomType, setRoomType] = useState<'Private room' | 'Studio' | '1-bedroom' | '2-bedroom'>('Studio');
  const [squareMeters, setSquareMeters] = useState('');
  const [monthlyRentPLN, setMonthlyRentPLN] = useState('');
  const [czynszAdminPLN, setCzynszAdminPLN] = useState('');
  const [depositPLN, setDepositPLN] = useState('');
  const [occupancyStatus, setOccupancyStatus] = useState<'' | 'occupied' | 'vacant'>('');
  const timing = timingLabels(occupancyStatus || undefined, locale);
  const [availableDate, setAvailableDate] = useState('');
  const [leaseEndDate, setLeaseEndDate] = useState('');
  const [landlordPhone, setLandlordPhone] = useState('');
  const [landlordEmail, setLandlordEmail] = useState('');
  const [landlordEmailPending, setLandlordEmailPending] = useState(false);
  const [billsMode, setBillsMode] = useState<NonNullable<Listing["billsMode"]> | "">("");
  const [fixedBillsPLN, setFixedBillsPLN] = useState("");
  const [reviewed, setReviewed] = useState(false);
  const [publishedId, setPublishedId] = useState('');
  const [landlordName, setLandlordName] = useState('');
  const [tenantName, setTenantName] = useState('');
  const [tenantEmail, setTenantEmail] = useState('');
  const [reasonForLeaving, setReasonForLeaving] = useState('');
  const [listingDescription, setListingDescription] = useState('');
  const [distanceToCampus, setDistanceToCampus] = useState('');
  const [flatmatesCount, setFlatmatesCount] = useState('');
  const [isFurnished, setIsFurnished] = useState(false);
  const [meldunekAllowed, setMeldunekAllowed] = useState(false);
  const [landlordApproved, setLandlordApproved] = useState(false);
  const [photoError, setPhotoError] = useState<string | null>(null);

  // Helper: ensures only digits (0-9) are accepted in numeric parts of the form
  const handleNumericInput = (setter: (val: string) => void) => (e: React.ChangeEvent<HTMLInputElement>) => {
    const digitsOnly = e.target.value.replace(/\D/g, '');
    setter(digitsOnly);
  };

  // Real photos uploaded from device or captured from site camera
  const [photos, setPhotos] = useState<string[]>([]);

  const draftKey = currentUser.id;
  const [draftReady,setDraftReady] = useState(false);
  const [draftStatus,setDraftStatus] = useState('');
  const formRef=useRef<HTMLFormElement>(null);
  const errorRef=useRef<HTMLParagraphElement>(null);
  const draft = {occupancyStatus,title,city,district,address,roomType,squareMeters,monthlyRentPLN,czynszAdminPLN,depositPLN,availableDate,leaseEndDate,landlordName,landlordPhone,landlordEmail,landlordEmailPending,tenantName,tenantEmail,reasonForLeaving,listingDescription,distanceToCampus,flatmatesCount,isFurnished,meldunekAllowed,landlordApproved,billsMode,fixedBillsPLN,photos};
  useEffect(()=>{let active=true;(async()=>{try{const saved=await draftStore('read',draftKey);if(active&&saved){if(typeof saved.title === typeof title) setTitle(saved.title);
if(typeof saved.city === typeof city) setCity(saved.city);
if(typeof saved.district === typeof district) setDistrict(saved.district);
if(typeof saved.address === typeof address) setAddress(saved.address);
if(typeof saved.roomType === typeof roomType) setRoomType(saved.roomType);
if(typeof saved.squareMeters === typeof squareMeters) setSquareMeters(saved.squareMeters);
if(typeof saved.monthlyRentPLN === typeof monthlyRentPLN) setMonthlyRentPLN(saved.monthlyRentPLN);
if(typeof saved.czynszAdminPLN === typeof czynszAdminPLN) setCzynszAdminPLN(saved.czynszAdminPLN);
if(typeof saved.depositPLN === typeof depositPLN) setDepositPLN(saved.depositPLN);
if(['occupied','vacant'].includes(saved.occupancyStatus)) setOccupancyStatus(saved.occupancyStatus);
if(typeof saved.availableDate === typeof availableDate) setAvailableDate(saved.availableDate);
if(typeof saved.leaseEndDate === typeof leaseEndDate) setLeaseEndDate(saved.leaseEndDate);
if(typeof saved.landlordName === typeof landlordName) setLandlordName(saved.landlordName);
if(typeof saved.landlordPhone === typeof landlordPhone) setLandlordPhone(saved.landlordPhone);
if(typeof saved.landlordEmail === typeof landlordEmail) setLandlordEmail(saved.landlordEmail);
if(typeof saved.landlordEmailPending === typeof landlordEmailPending) setLandlordEmailPending(saved.landlordEmailPending);
if(typeof saved.tenantName === typeof tenantName) setTenantName(saved.tenantName);
if(typeof saved.tenantEmail === typeof tenantEmail) setTenantEmail(saved.tenantEmail);
if(typeof saved.reasonForLeaving === typeof reasonForLeaving) setReasonForLeaving(saved.reasonForLeaving);
if(typeof saved.listingDescription === typeof listingDescription) setListingDescription(saved.listingDescription);
if(typeof saved.distanceToCampus === typeof distanceToCampus) {
  const minutes = schoolDistanceMinutes(saved.distanceToCampus);
  setDistanceToCampus(minutes === null ? '' : String(minutes));
}
if(typeof saved.flatmatesCount === typeof flatmatesCount) setFlatmatesCount(saved.flatmatesCount);
if(typeof saved.isFurnished === typeof isFurnished) setIsFurnished(saved.isFurnished);
if(typeof saved.meldunekAllowed === typeof meldunekAllowed) setMeldunekAllowed(saved.meldunekAllowed);
if(typeof saved.landlordApproved === typeof landlordApproved) setLandlordApproved(saved.landlordApproved);
if (["included", "fixed", "usage"].includes(saved.billsMode)) setBillsMode(saved.billsMode);
if (typeof saved.fixedBillsPLN === "string") setFixedBillsPLN(saved.fixedBillsPLN);
if(typeof saved.photos === typeof photos) setPhotos(saved.photos);}}catch{if(active)setDraftStatus(locale==='pl'?'Zapis szkicu jest niedostępny. Nie zamykaj strony.':'Draft storage unavailable. Keep this page open.');}finally{if(active)setDraftReady(true);}})();return()=>{active=false;};},[]);
  useEffect(()=>{if(!draftReady||isSuccess)return;draftStore('write',draftKey,draft).then(()=>setDraftStatus(locale==='pl'?'Szkic zapisany na tym urządzeniu.':'Draft saved on this device.')).catch(()=>setDraftStatus(locale==='pl'?'Nie zapisano szkicu. Nie zamykaj strony.':'Could not save draft. Keep this page open.'));},[draftReady,isSuccess,occupancyStatus,title,city,district,address,roomType,squareMeters,monthlyRentPLN,czynszAdminPLN,depositPLN,availableDate,leaseEndDate,landlordName,landlordPhone,landlordEmail,landlordEmailPending,tenantName,tenantEmail,reasonForLeaving,listingDescription,distanceToCampus,flatmatesCount,isFurnished,meldunekAllowed,landlordApproved,billsMode,fixedBillsPLN,photos]);
  const goToStep=(next:number)=>{setReviewed(false);const invalid=invalidListingStep(draft);if(next>step&&invalid!==null&&invalid<next){setPhotoError(locale==='pl'?'Uzupełnij wymagane pola przed przejściem dalej.':'Complete the required fields before continuing.');setStep(invalid);requestAnimationFrame(()=>{errorRef.current?.focus();formRef.current?.reportValidity();});return;}setPhotoError(null);setStep(next);};
  const stepComplete=(n:number)=>{const invalid=invalidListingStep(draft);return invalid===null||n<invalid;};
  const applyAgentPatch = (patch: ListingAgentPatch) => {
    if (patch.city && ['Kraków', 'Warsaw', 'Wrocław', 'Gdańsk', 'Lublin', 'Poznań'].includes(patch.city)) setCity(patch.city as typeof city);
    if (patch.district !== undefined) setDistrict(patch.district);
    if (patch.address !== undefined) setAddress(patch.address);
    if (patch.distanceToCampus !== undefined) setDistanceToCampus(patch.distanceToCampus);
    if (patch.roomType) setRoomType(patch.roomType);
    if (patch.squareMeters !== undefined) setSquareMeters(patch.squareMeters);
    if (patch.flatmatesCount !== undefined) setFlatmatesCount(patch.flatmatesCount);
    if (patch.isFurnished !== undefined) setIsFurnished(patch.isFurnished);
    if (patch.monthlyRentPLN !== undefined) setMonthlyRentPLN(patch.monthlyRentPLN);
    if (patch.czynszAdminPLN !== undefined) setCzynszAdminPLN(patch.czynszAdminPLN);
    if (patch.depositPLN !== undefined) setDepositPLN(patch.depositPLN);
    if (patch.billsMode !== undefined) setBillsMode(patch.billsMode);
    if (patch.fixedBillsPLN !== undefined) setFixedBillsPLN(patch.fixedBillsPLN);
    if (patch.availableDate !== undefined) setAvailableDate(patch.availableDate);
    if (patch.leaseEndDate !== undefined) setLeaseEndDate(patch.leaseEndDate);
    if (patch.landlordPhone !== undefined) setLandlordPhone(patch.landlordPhone);
    if (patch.landlordEmail !== undefined) setLandlordEmail(patch.landlordEmail);
    if (patch.landlordEmailPending !== undefined) setLandlordEmailPending(patch.landlordEmailPending);
    if (patch.landlordApproved !== undefined) setLandlordApproved(patch.landlordApproved);
    if (patch.meldunekAllowed !== undefined) setMeldunekAllowed(patch.meldunekAllowed);
    setReviewed(false);
    setPhotoError(null);
  };
  const importReferenceFile = async (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    event.target.value = '';
    if (!file) return;
    try {
      const raw = await file.text();
      const source = file.name.toLowerCase().endsWith('.json')
        ? (() => { try { return JSON.stringify(JSON.parse(raw)); } catch { return raw; } })()
        : raw;
      (['location', 'details', 'costs', 'photos'] as const).forEach((agentStep) => {
        applyAgentPatch(extractListingDraft(agentStep, source, locale === 'pl' ? 'pl' : 'en').patch);
      });
      setDraftStatus(locale === 'pl' ? 'Zaimportowano dane do sprawdzenia. Nic nie zostało opublikowane.' : 'Reference details imported for review. Nothing was published.');
    } catch {
      setPhotoError(locale === 'pl' ? 'Nie udało się odczytać pliku. Wklej najważniejsze dane ręcznie.' : 'The file could not be read. Paste the key details manually.');
    }
  };
  const agentMissing = {
    location: [!district.trim() && (locale === 'pl' ? 'dzielnica' : 'district'), !address.trim() && (locale === 'pl' ? 'adres ulicy' : 'street address')].filter(Boolean) as string[],
    details: [!squareMeters && (locale === 'pl' ? 'metraż' : 'area'), !roomType && (locale === 'pl' ? 'typ lokalu' : 'room type')].filter(Boolean) as string[],
    costs: [!monthlyRentPLN && (locale === 'pl' ? 'czynsz' : 'rent'), depositPLN === '' && (locale === 'pl' ? 'kaucja' : 'deposit'), !availableDate && (locale === 'pl' ? 'data dostępności' : 'availability date'), !leaseEndDate && (locale === 'pl' ? 'koniec umowy' : 'lease end')].filter(Boolean) as string[],
    photos: [!photos.length && (locale === 'pl' ? 'zdjęcie' : 'photo'), !landlordPhone && (locale === 'pl' ? 'telefon właściciela' : 'landlord phone'), !landlordEmail && !landlordEmailPending && (locale === 'pl' ? 'e-mail właściciela' : 'landlord email')].filter(Boolean) as string[],
  };
  const agentContext = { city, district, roomType, squareMeters, monthlyRentPLN, czynszAdminPLN, depositPLN, availableDate, leaseEndDate, landlordEmailPending, photosCount: photos.length };
  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (isSubmitting) return;
    const invalid=invalidListingStep(draft);
    if(invalid){setStep(invalid);setPhotoError(locale==='pl'?'Sprawdź wymagane pola, kwoty, daty oraz dane kontaktowe właściciela.':'Check required fields, amounts, dates and the landlord contact details.');requestAnimationFrame(()=>errorRef.current?.focus());return;}
    if(!reviewed){setReviewed(true);return;}
    if (photos.length === 0) {
      setPhotoError(
        locale === 'pl'
          ? 'Proszę dodać co najmniej jedno zdjęcie pokoju ze swojego urządzenia lub zrobić zdjęcie aparatem.'
          : 'Please upload from your device or take a picture of the room before publishing.'
      );
      return;
    }

    setPhotoError(null);
    setIsSubmitting(true);

    const finalImages = photos;

    const created: Listing = {
      id: `rel-${city.substring(0, 3).toLowerCase()}-${Date.now().toString().slice(-4)}`,
      type: 'lease_takeover',
      title: title ? title.slice(0, 50) : `${roomType} in ${district || city}`,
      city,
      district,
      address: publicListingAddress(address),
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
      images: finalImages,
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
        name: tenantName || currentUser.name || 'Departing Tenant',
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
      await draftStore('delete',draftKey).catch(()=>{});
      try { const mine=JSON.parse(localStorage.getItem('r8_my_listing_ids')||'[]');localStorage.setItem('r8_my_listing_ids',JSON.stringify([published.id,...mine.filter((id:string)=>id!==published.id)])); } catch {}
    } catch (error: any) {
      setPhotoError(error.message || 'Publishing failed. Please try again.');
    } finally { setIsSubmitting(false); }
  };

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900 pb-36 sm:pb-24 text-left font-sans">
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
          <form ref={formRef} onSubmit={handleSubmit} className="bg-white rounded-2xl sm:rounded-3xl border border-slate-200 p-4 sm:p-8 space-y-6 sm:space-y-8 shadow-xs">
            
            <div className="space-y-3" aria-label={locale === 'pl' ? 'Postęp tworzenia ogłoszenia' : 'Listing progress'}>
              <div className="flex flex-wrap items-center justify-between gap-2">
                <p className="text-sm font-bold text-slate-900" aria-live="polite">{locale === 'pl' ? `Krok ${step} z 4` : `Step ${step} of 4`}</p>
                <p role="status" className="text-xs text-slate-500">{draftStatus || (draftReady ? (locale === 'pl' ? 'Szkic zapisuje się na tym urządzeniu.' : 'Your draft is saved on this device.') : (locale === 'pl' ? 'Wczytywanie szkicu…' : 'Restoring your draft…'))}</p>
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
            {photoError && <p ref={errorRef} tabIndex={-1} role="alert" className="text-sm text-rose-700 bg-rose-50 border border-rose-200 p-3 rounded-xl">{photoError}</p>}

            {/* STEP 1: Location */}
            {step === 1 && (
              <ListingAgentStep
                step="location"
                locale={locale}
                title={locale === 'pl' ? 'Lokalizacja' : 'Location'}
                description={locale === 'pl' ? 'Opisz adres naturalnie. Onlo wyciągnie miasto i okolicę, ale numer lokalu zostanie pod Twoją kontrolą.' : 'Describe the address naturally. Onlo can extract the city and district while keeping the unit detail under your control.'}
                suggestions={locale === 'pl' ? ['Warszawa, Mokotów, ul. Puławska', 'Kraków, Krowodrza, 30 minut do uczelni'] : ['Warsaw, Mokotów, Puławska Street', 'Kraków, Krowodrza, 30 minutes to campus']}
                missing={agentMissing.location}
                context={{ city, district, distanceToCampus }}
                onApply={applyAgentPatch}
                manualFallback={(
              <div className="space-y-6">
                <div className="space-y-1">
                  <h3 className="text-base font-bold text-slate-900 flex items-center gap-2">
                    <MapPin className="w-4 h-4 text-indigo-600" />
                    <span>{locale === 'pl' ? 'Krok 1: Gdzie znajduje się pokój?' : 'Step 1: Where is your room located?'}</span>
                  </h3>
                  <p className="text-xs text-slate-500">
                    {locale === 'pl' ? 'Wybierz jedno z 6 głównych miast startowych Relok8 w Polsce.' : 'Select one of Relok8’s six primary launch cities in Poland.'}
                  </p>
                </div>

                <label className="flex cursor-pointer items-center justify-between gap-3 rounded-xl border border-dashed border-indigo-200 bg-indigo-50/40 px-3 py-3 text-xs text-indigo-900 hover:bg-indigo-50">
                  <span><strong className="block">{locale === 'pl' ? 'Importuj istniejące ogłoszenie lub umowę' : 'Import an existing listing or rental agreement'}</strong><span className="mt-0.5 block text-[11px] text-slate-600">{locale === 'pl' ? 'Relok8 odczyta dostępny tekst lokalnie i pokaże dane do sprawdzenia.' : 'Relok8 reads available text locally and shows details for your review.'}</span></span>
                  <span className="shrink-0 rounded-lg bg-white px-3 py-2 font-bold text-indigo-700 shadow-sm">{locale === 'pl' ? 'Wybierz plik' : 'Choose file'}</span>
                  <input type="file" accept=".txt,.json,.csv,.pdf,application/pdf,text/plain,application/json,text/csv" onChange={importReferenceFile} className="sr-only" />
                </label>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label htmlFor="listing-city" className="block text-xs font-bold text-slate-700 mb-1.5">
                      {locale === 'pl' ? 'Miasto' : 'City'} *
                    </label>
                    <select id="listing-city"
                      value={city}
                      onChange={(e) => setCity(e.target.value as any)}
                      className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-xs font-semibold text-slate-900 focus:outline-none focus:ring-2 focus:ring-indigo-600 bg-white"
                    >
                      <option value="Warsaw">Warsaw (Warszawa)</option>
                      <option value="Kraków">Kraków</option>
                      <option value="Wrocław">Wrocław</option>
                      <option value="Gdańsk">Gdańsk</option>
                      <option value="Lublin">Lublin</option>
                      <option value="Poznań">Poznań</option>
                    </select>
                  </div>

                  <div>
                    <label htmlFor="listing-district" className="block text-xs font-bold text-slate-700 mb-1.5">
                      {locale === 'pl' ? 'Dzielnica' : 'District'} *
                    </label>
                    <input id="listing-district"
                      type="text"
                      required
                      value={district}
                      onChange={(e) => setDistrict(e.target.value)}
                      placeholder="e.g. Mokotów, Śródmieście, Krowodrza"
                      className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-xs text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-indigo-600"
                    />
                  </div>

                  <div className="sm:col-span-2">
                    <label htmlFor="listing-address" className="block text-xs font-bold text-slate-700 mb-1.5">
                      {locale === 'pl' ? 'Dokładny adres' : 'Street address'} *
                    </label>
                    <input id="listing-address"
                      type="text"
                      required
                      value={address}
                      onChange={(e) => setAddress(e.target.value)}
                      placeholder="e.g. ul. Puławska 42 / 12"
                      className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-xs text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-indigo-600"
                    />
                    <p className="mt-1.5 text-[11px] leading-4 text-slate-500">{locale === 'pl' ? 'W ogłoszeniu pokazujemy ulicę i numer budynku. Numer lokalu pozostaje prywatny.' : 'The public listing shows the street and building number. The apartment unit stays private.'}</p>
                  </div>

                  <div className="sm:col-span-2">
                    <label htmlFor="listing-distanceToCampus" className="block text-xs font-bold text-slate-700 mb-1.5">
                      {locale === 'pl' ? 'Czas dojazdu do szkoły (minuty)' : 'Travel time to school (minutes)'}
                    </label>
                    <input id="listing-distanceToCampus"
                      type="number"
                      min="1"
                      max="240"
                      step="1"
                      inputMode="numeric"
                      value={distanceToCampus}
                      onChange={handleNumericInput(setDistanceToCampus)}
                      placeholder="e.g. 30"
                      className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-xs text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-indigo-600"
                    />
                    <p className="mt-1.5 text-[11px] leading-4 text-slate-500">
                      {locale === 'pl' ? 'Podaj typowy czas podróży w jedną stronę.' : 'Enter the typical one-way travel time.'}
                    </p>
                  </div>
                </div>

                <div className="flex justify-end pt-4">
                  <button
                    type="button"
                    onClick={() => goToStep(2)}
                    className="px-6 py-2.5 rounded-xl bg-slate-900 text-white text-xs font-bold hover:bg-slate-800 transition-colors cursor-pointer"
                  >
                    {locale === 'pl' ? 'Dalej: Szczegóły lokalu' : 'Next: Room Specs'} &rarr;
                  </button>
                </div>
              </div>
                )}
              />
            )}

            {/* STEP 2: Room Specs */}
            {step === 2 && (
              <ListingAgentStep
                step="details"
                locale={locale}
                title={locale === 'pl' ? 'Szczegóły lokalu' : 'Room details'}
                description={locale === 'pl' ? 'Opisz tylko to, co wiesz. Onlo nie dopisze udogodnień, których nie potwierdzisz.' : 'Describe only what you know. Onlo will not add amenities you did not confirm.'}
                suggestions={locale === 'pl' ? ['Studio 28 m², umeblowane', 'Prywatny pokój 14 m², dwóch współlokatorów'] : ['Furnished studio, 28 square metres', 'Private room, 14 m², two flatmates']}
                missing={agentMissing.details}
                context={{ roomType, squareMeters, flatmatesCount, isFurnished }}
                onApply={applyAgentPatch}
                manualFallback={(
              <div className="space-y-6">
                <div className="space-y-1">
                  <h3 className="text-base font-bold text-slate-900 flex items-center gap-2">
                    <Home className="w-4 h-4 text-indigo-600" />
                    <span>{locale === 'pl' ? 'Krok 2: Parametry i wyposażenie' : 'Step 2: Room specifications'}</span>
                  </h3>
                  <p className="text-xs text-slate-500">
                    {locale === 'pl' ? 'Określ typ pokoju, metraż oraz liczbę współlokatorów.' : 'Specify the room type, square meters, and whether it is furnished.'}
                  </p>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label htmlFor="listing-roomType" className="block text-xs font-bold text-slate-700 mb-1.5">
                      {locale === 'pl' ? 'Typ pokoju' : 'Room Type'} *
                    </label>
                    <select id="listing-roomType"
                      value={roomType}
                      onChange={(e) => setRoomType(e.target.value as any)}
                      className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-xs font-semibold text-slate-900 focus:outline-none focus:ring-2 focus:ring-indigo-600 bg-white"
                    >
                      <option value="Studio">Studio (kawalerka)</option>
                      <option value="Private room">Private room (pokój 1-osobowy)</option>
                      <option value="1-bedroom">1-Bedroom (mieszkanie 2-pokojowe)</option>
                      <option value="2-bedroom">2-Bedroom</option>
                    </select>
                  </div>

                  <div>
                    <label htmlFor="listing-squareMeters" className="block text-xs font-bold text-slate-700 mb-1.5">
                      {locale === 'pl' ? 'Powierzchnia (m²)' : 'Area in m²'} *
                    </label>
                    <input id="listing-squareMeters"
                      type="text"
                      inputMode="numeric"
                      pattern="[0-9]*"
                      required
                      value={squareMeters}
                      onChange={handleNumericInput(setSquareMeters)}
                      placeholder={locale === 'pl' ? 'np. 28' : 'e.g. 28'}
                      className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-xs text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-indigo-600"
                    />
                  </div>

                  {roomType === 'Private room' && (
                    <div>
                      <label htmlFor="listing-flatmatesCount" className="block text-xs font-bold text-slate-700 mb-1.5">
                        {locale === 'pl' ? 'Liczba współlokatorów' : 'Number of flatmates in apartment'}
                      </label>
                      <input id="listing-flatmatesCount"
                        type="text"
                        inputMode="numeric"
                        pattern="[0-9]*"
                        value={flatmatesCount}
                        onChange={handleNumericInput(setFlatmatesCount)}
                        placeholder={locale === 'pl' ? 'np. 2' : 'e.g. 2'}
                        className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-xs text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-indigo-600"
                      />
                    </div>
                  )}

                  <div className="flex items-center gap-3 pt-6">
                    <input
                      type="checkbox"
                      id="furnishedCheck"
                      checked={isFurnished}
                      onChange={(e) => setIsFurnished(e.target.checked)}
                      className="w-4 h-4 text-indigo-600 rounded border-slate-300 focus:ring-indigo-500"
                    />
                    <label htmlFor="furnishedCheck" className="text-xs font-bold text-slate-800 cursor-pointer">
                      {locale === 'pl' ? 'Lokal w pełni umeblowany (łóżko, biurko, szafa)' : 'Fully furnished (bed, study desk, wardrobe)'}
                    </label>
                  </div>
                </div>

                <div className="flex items-center justify-between pt-4">
                  <button
                    type="button"
                    onClick={() => goToStep(1)}
                    className="px-4 py-2 rounded-xl text-slate-600 hover:text-slate-900 text-xs font-semibold cursor-pointer"
                  >
                    &larr; {locale === 'pl' ? 'Wróć' : 'Back'}
                  </button>
                  <button
                    type="button"
                    onClick={() => goToStep(3)}
                    className="px-6 py-2.5 rounded-xl bg-slate-900 text-white text-xs font-bold hover:bg-slate-800 transition-colors cursor-pointer"
                  >
                    {locale === 'pl' ? 'Dalej: Czynsz & Daty' : 'Next: Rent & Dates'} &rarr;
                  </button>
                </div>
              </div>
                )}
              />
            )}

            {/* STEP 3: Rent & Dates */}
            {step === 3 && (
              <ListingAgentStep
                step="costs"
                locale={locale}
                title={locale === 'pl' ? 'Koszty i daty' : 'Costs and dates'}
                description={locale === 'pl' ? 'Podaj kwoty i terminy w jednym zdaniu. Onlo pokaże je do sprawdzenia, zanim przejdziesz dalej.' : 'Give the amounts and dates in one sentence. Onlo will show them for review before you continue.'}
                suggestions={locale === 'pl' ? ['Czynsz 2400 zł, kaucja 2500 zł, od 2026-09-01 do 2027-06-30', 'Media w cenie, czynsz administracyjny 400 zł'] : ['Rent 2400 PLN, deposit 2500 PLN, available 2026-09-01 until 2027-06-30', 'Bills included, administration 400 PLN']}
                missing={agentMissing.costs}
                context={{ monthlyRentPLN, czynszAdminPLN, depositPLN, billsMode, fixedBillsPLN, availableDate, leaseEndDate, occupancyStatus }}
                onApply={applyAgentPatch}
                manualFallback={(
              <div className="space-y-6">
                <div className="space-y-1">
                  <h3 className="text-base font-bold text-slate-900 flex items-center gap-2">
                    <DollarSign className="w-4 h-4 text-indigo-600" />
                    <span>{locale === 'pl' ? 'Krok 3: Koszty i terminy najmu' : 'Step 3: Rent, deposit & timeline'}</span>
                  </h3>
                  <p className="text-xs text-slate-500">
                    {locale === 'pl' ? 'Podaj rzeczywisty czynsz i dodatkowe opłaty. Potwierdź warunki z właścicielem.' : 'Enter the actual rent and additional charges. Confirm the final terms with the landlord.'}
                  </p>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label htmlFor="listing-monthlyRentPLN" className="block text-xs font-bold text-slate-700 mb-1.5">
                      {locale === 'pl' ? 'Czynsz najmu (PLN / miesiąc)' : 'Monthly rent (PLN / month)'} *
                    </label>
                    <input id="listing-monthlyRentPLN"
                      type="text"
                      inputMode="numeric"
                      pattern="[0-9]*"
                      required
                      value={monthlyRentPLN}
                      onChange={handleNumericInput(setMonthlyRentPLN)}
                      placeholder={locale === 'pl' ? 'np. 2400' : 'e.g. 2400'}
                      className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-xs font-semibold text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-indigo-600"
                    />
                  </div>

                  <div>
                    <label htmlFor="listing-czynszAdminPLN" className="block text-xs font-bold text-slate-700 mb-1.5">
                      {locale === 'pl' ? 'Opłaty administracyjne / czynsz adm. (PLN)' : 'Additional administration (PLN; enter 0 if included)'}
                    </label>
                    <input id="listing-czynszAdminPLN"
                      type="text"
                      inputMode="numeric"
                      pattern="[0-9]*"
                      required
                      value={czynszAdminPLN}
                      onChange={handleNumericInput(setCzynszAdminPLN)}
                      placeholder={locale === 'pl' ? 'np. 400' : 'e.g. 400'}
                      className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-xs text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-indigo-600"
                    />
                  </div>

                  <label className="block text-xs font-bold text-slate-700">
                    {locale === 'pl' ? 'Media (opcjonalnie)' : 'Utility bills (optional)'}
                    <select value={billsMode} onChange={e => setBillsMode(e.target.value as typeof billsMode)} className="mt-1.5 w-full rounded-xl border border-slate-200 px-3 py-2.5">
                      <option value="">{locale === 'pl' ? 'Do ustalenia' : 'Not specified'}</option>
                      <option value="included">{billsLabel('included', undefined, locale)}</option>
                      <option value="fixed">{locale === 'pl' ? 'Stała kwota miesięczna' : 'Fixed monthly amount'}</option>
                      <option value="usage">{billsLabel('usage', undefined, locale)}</option>
                    </select>
                  </label>
                  {billsMode === 'fixed' && <label className="block text-xs font-bold text-slate-700">
                    {locale === 'pl' ? 'Miesięczny koszt mediów (PLN)' : 'Monthly utility bills (PLN)'}
                    <input type="number" min="0.01" step="0.01" required value={fixedBillsPLN} onChange={e => setFixedBillsPLN(e.target.value)} className="mt-1.5 w-full rounded-xl border border-slate-200 px-3 py-2.5" />
                  </label>}
                  <div>
                    <label htmlFor="listing-depositPLN" className="block text-xs font-bold text-slate-700 mb-1.5">
                      {locale === 'pl' ? 'Wysokość kaucji (PLN)' : 'Security deposit (PLN)'} *
                    </label>
                    <input id="listing-depositPLN"
                      type="text"
                      inputMode="numeric"
                      pattern="[0-9]*"
                      required
                      value={depositPLN}
                      onChange={handleNumericInput(setDepositPLN)}
                      placeholder={locale === 'pl' ? 'np. 2500' : 'e.g. 2500'}
                      className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-xs font-semibold text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-indigo-600"
                    />
                  </div>

                  <div className="sm:col-span-2 rounded-xl border border-slate-200 bg-slate-50 p-4 space-y-3">
                    <label className="grid gap-2 text-sm font-semibold">{locale === 'pl' ? 'Czy ktoś teraz mieszka w lokalu?' : 'Is someone living here now?'} *
                      <select required value={occupancyStatus} onChange={e => setOccupancyStatus(e.target.value as typeof occupancyStatus)} className="w-full rounded-lg border border-slate-300 bg-white p-3 text-sm">
                        <option value="">{locale === 'pl' ? 'Wybierz stan zamieszkania' : 'Choose occupancy'}</option>
                        <option value="occupied">{locale === 'pl' ? 'Tak — mieszkam tu i szukam następcy' : 'Occupied — I live here and want a replacement'}</option>
                        <option value="vacant">{locale === 'pl' ? 'Nie — lokal jest już wolny' : 'Vacant — nobody lives here now'}</option>
                      </select>
                    </label>
                    <p className="text-xs text-slate-600">{locale === 'pl' ? 'Publikacja oznacza przyjmowanie zapytań, a nie potwierdzenie wolnego lokalu. Nie wpisuj daty rozpoczęcia swojej obecnej umowy.' : 'Publishing means you are accepting enquiries, not confirming a vacant home. Do not enter the date your own lease originally started.'}</p>
                  </div>
                  <div>
                    <label htmlFor="listing-availableDate" className="block text-xs font-bold text-slate-700 mb-1.5">
                      {timing.date} *
                    </label>
                    <input id="listing-availableDate"
                      type="date"
                      required
                      value={availableDate}
                      onChange={(e) => setAvailableDate(e.target.value)}
                      className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-xs text-slate-900 focus:outline-none focus:ring-2 focus:ring-indigo-600"
                    />
                  </div>

                  <div className="sm:col-span-2">
                    <label htmlFor="listing-leaseEndDate" className="block text-xs font-bold text-slate-700 mb-1.5">
                      {timing.end} *
                    </label>
                    <input id="listing-leaseEndDate"
                      type="date"
                      required
                      value={leaseEndDate}
                      onChange={(e) => setLeaseEndDate(e.target.value)}
                      min={isDateOnly(availableDate) ? new Date(Date.parse(availableDate + 'T00:00:00Z') + 86400000).toISOString().slice(0,10) : undefined}
                      className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-xs text-slate-900 focus:outline-none focus:ring-2 focus:ring-indigo-600"
                    />
                  </div>
                </div>

                <div className="flex items-center justify-between pt-4">
                  <button
                    type="button"
                    onClick={() => goToStep(2)}
                    className="px-4 py-2 rounded-xl text-slate-600 hover:text-slate-900 text-xs font-semibold cursor-pointer"
                  >
                    &larr; {locale === 'pl' ? 'Wróć' : 'Back'}
                  </button>
                  <button
                    type="button"
                    onClick={() => goToStep(4)}
                    className="px-6 py-2.5 rounded-xl bg-slate-900 text-white text-xs font-bold hover:bg-slate-800 transition-colors cursor-pointer"
                  >
                    {locale === 'pl' ? 'Dalej: Zdjęcia & Zgody' : 'Next: Photos & Landlord'} &rarr;
                  </button>
                </div>
              </div>
                )}
              />
            )}

            {/* STEP 4: Photos, Landlord Consent & Submit */}
            {step === 4 && (
              <ListingAgentStep
                step="photos"
                locale={locale}
                title={locale === 'pl' ? 'Zdjęcia i zgody' : 'Photos and consent'}
                description={locale === 'pl' ? 'Dodaj zdjęcia, kontakt właściciela i zgody. Onlo pomoże przygotować kolejność, ale nie wyśle zaproszenia bez Twojego potwierdzenia.' : 'Add photos, landlord contact details, and consent. Onlo can prepare the review, but it never sends an invitation without your confirmation.'}
                suggestions={locale === 'pl' ? ['E-mail właściciela to landlord@example.com, telefon +48 123 456 789', 'Nie znam jeszcze e-maila właściciela'] : ['Landlord email is landlord@example.com, phone +48 123 456 789', "I don't have the landlord email yet"]}
                missing={agentMissing.photos}
                context={{ photosCount: photos.length, landlordEmailPending, landlordApproved, meldunekAllowed }}
                onApply={applyAgentPatch}
                manualFallback={(
              <div className="space-y-6">
                <div className="space-y-1">
                  <h3 className="text-base font-bold text-slate-900 flex items-center gap-2">
                    <UploadCloud className="w-4 h-4 text-indigo-600" />
                    <span>{locale === 'pl' ? 'Krok 4: Zdjęcia i weryfikacja' : 'Step 4: Photos & Landlord Agreement'}</span>
                  </h3>
                  <p className="text-xs text-slate-500">
                    {locale === 'pl' ? 'Dodaj maksymalnie 8 aktualnych zdjęć. Usuń twarze, dokumenty, numery lokalu i inne dane osobowe.' : 'Add up to 8 recent photos. Remove faces, documents, apartment numbers, and other personal information.'}
                  </p>
                </div>

                <div className="rounded-2xl border border-slate-200 bg-white p-4 space-y-4">
                  <div>
                    <h4 className="text-sm font-bold text-slate-900">{locale === 'pl' ? 'Prywatne dane kontaktowe wynajmującego' : 'Private landlord contact details'}</h4>
                    <p className="mt-1 text-xs text-slate-500">{locale === 'pl' ? 'Te dane nie będą widoczne publicznie. E-mail służy do wysłania bezpiecznego zaproszenia do procesu zatwierdzania.' : 'These details are never shown publicly. The email is used to send a secure invitation into the approval workflow.'}</p>
                  </div>
                  <label className="block text-xs font-bold text-slate-700 space-y-2">{locale==='pl'?'Prywatny numer telefonu właściciela *':'Private landlord phone number *'}<input type="tel" placeholder="+48 123 456 789" required value={landlordPhone} onChange={e=>{setLandlordPhone(e.target.value);setReviewed(false);}} className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-xs text-slate-900 focus:outline-none focus:ring-2 focus:ring-indigo-600"/></label>
                  <label className="block text-xs font-bold text-slate-700 space-y-2">{locale==='pl'?'E-mail właściciela *':'Landlord email *'}<input type="email" placeholder="landlord@example.com" required={!landlordEmailPending} disabled={landlordEmailPending} value={landlordEmail} onChange={e=>{setLandlordEmail(e.target.value);setReviewed(false);}} className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-xs text-slate-900 focus:outline-none focus:ring-2 focus:ring-indigo-600 disabled:bg-slate-100 disabled:text-slate-500"/></label>
                  <label className="flex items-start gap-2.5 text-xs text-slate-700 cursor-pointer">
                    <input type="checkbox" checked={landlordEmailPending} onChange={e=>{setLandlordEmailPending(e.target.checked);setReviewed(false);}} className="mt-0.5 h-4 w-4 rounded border-slate-300 text-indigo-600 focus:ring-indigo-500" />
                    <span><strong>{locale === 'pl' ? 'Nie mam jeszcze adresu e-mail.' : "I don't have the email yet."}</strong> {locale === 'pl' ? 'Mogę opublikować teraz, ale Relok8 będzie przypominać mi o dodaniu go. Wynajmujący nie może zatwierdzić kandydata, dopóki nie przyjmie zaproszenia.' : 'I can publish now, but Relok8 will keep reminding me to add it. The landlord cannot approve an applicant until they accept the invitation.'}</span>
                  </label>
                </div>
                {/* Photo Upload & Camera Capture Component */}
                <div className="space-y-3">
                  <div className="flex items-center justify-between">
                    <label className="block text-xs font-bold text-slate-800">
                      {locale === 'pl' ? 'Zdjęcia oferty (min. 1 zdjęcie)' : 'Listing Photos (at least 1 photo)'} *
                    </label>
                    <span className="text-[11px] text-slate-500">
                      {locale === 'pl' ? 'Prawdziwe zdjęcia z Twojego lokalu' : 'Real photos from your place'}
                    </span>
                  </div>

                  <PhotoUploader
                    photos={photos}
                    onChange={(newPhotos) => {
                      setPhotos(newPhotos);
                      if (newPhotos.length > 0) setPhotoError(null);
                    }}
                    locale={locale}
                    maxPhotos={8}
                  />

                  {photoError && (
                    <div className="p-3 rounded-xl bg-rose-50 border border-rose-200 text-rose-800 text-xs font-semibold flex items-center gap-2">
                      <AlertCircle className="w-4 h-4 text-rose-600 shrink-0" />
                      <span>{photoError}</span>
                    </div>
                  )}
                </div>

                {/* Landlord & Meldunek Consent Checks */}
                <div className="p-4 rounded-2xl bg-indigo-50/60 border border-indigo-100 space-y-3">
                  <div className="text-xs font-bold text-indigo-950 flex items-center gap-1.5">
                    <Shield className="w-4 h-4 text-indigo-600" />
                    <span>{locale === 'pl' ? 'Zgoda właściciela i meldunek' : 'Landlord Approval & Meldunek'}</span>
                  </div>

                  <div className="space-y-2 text-xs">
                    <label className="flex items-start gap-2.5 cursor-pointer">
                      <input
                        type="checkbox"
                        checked={landlordApproved}
                        onChange={(e) => setLandlordApproved(e.target.checked)}
                        className="w-4 h-4 mt-0.5 text-indigo-600 rounded border-slate-300 focus:ring-indigo-500"
                      />
                      <span className="text-slate-700 font-medium">
                        {locale === 'pl'
                          ? 'Omówiłem zmianę najemcy z właścicielem. To moje oświadczenie, nie zweryfikowana zgoda.'
                          : 'I have discussed a possible replacement with the landlord. This is my statement, not verified approval.'}
                      </span>
                    </label>

                    <label className="flex items-start gap-2.5 cursor-pointer">
                      <input
                        type="checkbox"
                        checked={meldunekAllowed}
                        onChange={(e) => setMeldunekAllowed(e.target.checked)}
                        className="w-4 h-4 mt-0.5 text-indigo-600 rounded border-slate-300 focus:ring-indigo-500"
                      />
                      <span className="text-slate-700 font-medium">
                        {locale === 'pl'
                          ? 'Właściciel wyraża zgodę na meldunek czasowy nowego najemcy w urzędzie (PESEL).'
                          : 'The landlord permits address registration (meldunek) for tenants who need it.'}
                      </span>
                    </label>
                  </div>
                </div>

                <div className="rounded-2xl border border-slate-200 bg-slate-50 p-4 space-y-3">
                  <div className="flex flex-wrap items-start justify-between gap-3">
                    <div>
                      <h4 className="text-sm font-bold text-slate-900">{locale === 'pl' ? 'Opis ogłoszenia do sprawdzenia' : 'Listing description to review'}</h4>
                      <p className="mt-1 text-xs text-slate-500">{locale === 'pl' ? 'Onlo tworzy opis wyłącznie z potwierdzonych pól. Możesz go dowolnie edytować.' : 'Onlo uses only confirmed fields. Edit the draft before it is shown to anyone.'}</p>
                    </div>
                    <button
                      type="button"
                      onClick={() => setListingDescription(buildListingDescription({ locale: locale === 'pl' ? 'pl' : 'en', roomType, squareMeters, district, city, isFurnished, flatmatesCount, distanceToCampus, billsMode }))}
                      className="inline-flex min-h-9 items-center gap-2 rounded-lg border border-indigo-200 bg-white px-3 text-[11px] font-bold text-indigo-800 hover:bg-indigo-50"
                    >
                      {locale === 'pl' ? 'Utwórz szkic Onlo' : 'Generate Onlo draft'}
                    </button>
                  </div>
                  <textarea
                    id="listing-description"
                    value={listingDescription}
                    onChange={(event) => { setListingDescription(event.target.value); setReviewed(false); }}
                    rows={4}
                    placeholder={locale === 'pl' ? 'Dodaj własny opis albo utwórz szkic Onlo.' : 'Add your own description or generate an Onlo draft.'}
                    className="w-full resize-y rounded-xl border border-slate-200 bg-white px-3 py-2.5 text-sm text-slate-900 outline-none focus:border-indigo-500 focus:ring-2 focus:ring-indigo-200"
                  />
                </div>

                {reviewed && <div className="rounded-2xl border border-indigo-200 bg-indigo-50 p-4 text-sm space-y-2" role="status"><strong>{locale==='pl'?'Podsumowanie ogłoszenia':'Review your listing'}</strong><p>{roomType} · {district}, {city} · {squareMeters} m²</p><p>{address}</p><p>{listingDescription || (locale === 'pl' ? 'Brak opisu — dodaj opis przed publikacją.' : 'No description yet — add one before publishing.')}</p><p>{timing.occupancy}</p><p>{timing.date}: {availableDate} · {timing.end}: {leaseEndDate}</p><p>{timing.notice}</p><p>{formatPLN(knownMonthlyCost({monthlyRentPLN:Number(monthlyRentPLN),czynszAdminPLN:Number(czynszAdminPLN),billsMode,fixedBillsPLN:Number(fixedBillsPLN)}),locale)} / {locale==='pl'?'miesiąc':'month'} · {billsLabel(billsMode, Number(fixedBillsPLN), locale)}</p><p>{locale==='pl'?'Kaucja: ':'Deposit: '}{formatPLN(Number(depositPLN),locale)}</p><p>{photos.length} {locale==='pl'?'zdjęć · numer telefonu właściciela:':'photos · landlord phone number:'} {landlordPhone}</p><p>{locale === 'pl' ? 'E-mail właściciela:' : 'Landlord email:'} {landlordEmailPending ? (locale === 'pl' ? 'do dodania później — przypomnienia aktywne' : 'add later — reminders active') : normalizeLandlordEmail(landlordEmail)}</p><p>{locale==='pl'?'Sprawdź dane. Relok8 nie pobiera płatności ani nie gwarantuje zwrotu kaucji.':'Check the details. Relok8 does not collect payments or guarantee deposit returns.'}</p></div>}
                <div className="flex flex-col-reverse sm:flex-row sm:items-center justify-between gap-3 pt-4">
                  <button
                    type="button"
                    onClick={() => goToStep(3)}
                    className="w-full sm:w-auto px-4 py-2.5 rounded-xl text-slate-600 hover:text-slate-900 text-xs font-semibold cursor-pointer text-center"
                  >
                    &larr; {locale === 'pl' ? 'Wróć' : 'Back'}
                  </button>
                  <button
                    type="submit"
                    disabled={isSubmitting || !draftReady}
                    className="w-full sm:w-auto px-6 sm:px-8 py-3 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-bold transition-all shadow-md cursor-pointer disabled:opacity-50 text-center"
                  >
                    {isSubmitting ? (locale === 'pl' ? 'Publikowanie...' : 'Publishing...') : !reviewed ? (locale==='pl'?'Sprawdź przed publikacją':'Review before publishing') : (locale==='pl'?'Opublikuj ogłoszenie':'Publish listing')}
                  </button>
                </div>
              </div>
                )}
              />
            )}

          </form>
        )}

      </div>
    </div>
  );
};
