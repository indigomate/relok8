import { ListingPhoto } from '../components/ListingPhoto';
import { AvailabilityBanner } from '../components/AvailabilityBanner';
import { timingLabels, availabilityState, canRequestTakeover } from '../utils/leaseTiming';
import { billsLabel } from '../utils/listingFlow';
import {ReportListing} from '../components/ReportListing';
import {knownMonthlyCost} from '../utils/listingFlow';
import {navigateTo} from '../utils/router';
import { createOrGetThread, sendThreadMessage } from '../lib/api';
import React, { useState, useEffect } from 'react';
import { ArrowLeft, Heart, Share2, MapPin, Check, ChevronLeft, ChevronRight, ChevronDown, MessageSquare, Maximize2, Clock } from 'lucide-react';
import { Listing, isExampleListing } from '../types';
import { formatPLN, formatDate, SupportedLocale } from '../utils/formatters';
import { ImageLightbox } from '../components/ImageLightbox';
import { AIProxyChatModal } from '../components/AIProxyChatModal';
import { useConvex } from '../lib/convex/client';
import { Button, Dialog, FormField, StatusMessage, Textarea } from '../components/ui';
import { formatSchoolDistance } from '../utils/schoolDistance';
import { JourneyRoadmap } from '../components/JourneyRoadmap';

interface ListingDetailPageProps {
  openComposer?: boolean;
  listing: Listing;
  onBack: () => void;
  isSaved: boolean;
  onToggleSave: (id: string) => void;
  locale?: SupportedLocale;
  currentUser?: { name: string; email: string; avatar?: string } | null;
  onRequireLogin?: (reason: string) => void;
}

export const ListingDetailPage: React.FC<ListingDetailPageProps> = ({
  listing,
  openComposer = false,
  onBack,
  isSaved,
  onToggleSave,
  locale = 'en',
  currentUser,
  onRequireLogin,
}) => {
  const [activePhotoIdx, setActivePhotoIdx] = useState(0);
  const [photoLoaded, setPhotoLoaded] = useState<Record<number, boolean>>({});

  // Safety watchdog: prevent hanging loading spinners on detail page
  useEffect(() => {
    const timer = setTimeout(() => {
      setPhotoLoaded((prev) => ({ ...prev, [activePhotoIdx]: true }));
    }, 1000);
    return () => clearTimeout(timer);
  }, [activePhotoIdx, listing.images]);

  const [copied, setCopied] = useState(false);
  const [isTakeoverFaqOpen, setIsTakeoverFaqOpen] = useState(false);
  const [isLightboxOpen, setIsLightboxOpen] = useState(false);
  const [requestError, setRequestError] = useState('');
  const openRequestConversation = async () => {
    if (!currentUser) {
      const returnUrl = new URL(window.location.href);
      returnUrl.searchParams.set('intent', 'request');
      window.history.replaceState(window.history.state, '', returnUrl.pathname + returnUrl.search + returnUrl.hash);
      onRequireLogin?.(locale === 'pl' ? 'Zaloguj się, aby złożyć wniosek.' : 'Sign in to request landlord approval.');
      return;
    }
    setInquiryPending(true);
    setRequestError('');
    try {
      const thread = await createOrGetThread(listing.id);
      navigateTo((locale === 'pl' ? '/pl' : '') + '/messages', {thread:thread.id});
    } catch (error: any) {
      setRequestError(typeof error?.data === 'string' ? error.data : locale === 'pl' ? 'Nie udało się otworzyć rozmowy.' : 'Could not open this conversation. Please try again.');
    } finally {
      setInquiryPending(false);
    }
  };
  const [isAIChatOpen, setIsAIChatOpen] = useState(false);
  const [isContactModalOpen, setIsContactModalOpen] = useState(openComposer && !!currentUser);
  const [inquiryText, setInquiryText] = useState('');
  const [inquiryPending,setInquiryPending]=useState(false);
  const [inquiryError, setInquiryError] = useState('');

  useEffect(() => {
    if (!currentUser || new URLSearchParams(window.location.search).get('intent') !== 'request') return;
    const returnUrl = new URL(window.location.href);
    returnUrl.searchParams.delete('intent');
    window.history.replaceState(window.history.state, '', returnUrl.pathname + returnUrl.search + returnUrl.hash);
    void openRequestConversation();
  }, [currentUser?.email, listing.id]);

  useEffect(() => {
    if (!currentUser || new URLSearchParams(window.location.search).get('compose') !== '1') return;
    const returnUrl = new URL(window.location.href);
    returnUrl.searchParams.delete('compose');
    window.history.replaceState(window.history.state, '', returnUrl.pathname + returnUrl.search + returnUrl.hash);
    setIsContactModalOpen(true);
  }, [currentUser?.email, listing.id]);

  const convex = useConvex();
  const convexDoc = convex.db.listings.find((l) => l._id === listing.id);
  const isLocked = Boolean(convexDoc?.isLocked && convexDoc.lockedUntil && convexDoc.lockedUntil > Date.now());
  const isDemo = isExampleListing(listing);

  const tenant = listing.currentTenant || (listing as any).departingTenant || {
    name: 'Listing author',
    status: '',
    avatar: '',
    reasonForLeaving: ''
  };

  const handleShare = async () => {
    try {
      if (navigator.share) {
        await navigator.share({ title: listing.title, url: window.location.href });
      } else {
        await navigator.clipboard.writeText(window.location.href);
      }
      setCopied(true);
      setTimeout(() => setCopied(false), 2500);
    } catch {
      // Share sheets can be dismissed. Keep the listing usable without surfacing a false error.
    }
  };

  const handleSendInquiry = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!currentUser) {
      if (onRequireLogin) {
        const returnUrl = new URL(window.location.href);
        returnUrl.searchParams.set('compose', '1');
        window.history.replaceState(window.history.state, '', returnUrl.pathname + returnUrl.search + returnUrl.hash);
        onRequireLogin(`Sign up or log in to message ${tenant.name} directly and coordinate the lease takeover.`);
      }
      return;
    }
    if(inquiryPending)return;
    setInquiryError('');
    setInquiryPending(true);
    const finalMessage = inquiryText.trim() || `Hi ${tenant.name}, I am interested in your listing on ${listing.address}. Could we confirm the occupancy, proposed takeover date (${formatDate(listing.availableDate, locale)}) and arrange a viewing?`;
    try {
      const thread = await createOrGetThread(listing.id);
      await sendThreadMessage(thread.id, finalMessage);
      navigateTo((locale === "pl" ? "/pl" : "") + "/messages", {thread:thread.id});
      return;
    } catch (error: any) {
      setInquiryPending(false);
      setInquiryError(typeof error.data === 'string' ? error.data : error instanceof Error ? error.message : 'Could not send your message. Please try again.');
      return;
    }
  };

  const handleMessageClick = () => {
    if (!currentUser) {
      if (onRequireLogin) {
        const returnUrl = new URL(window.location.href);
        returnUrl.searchParams.set('compose', '1');
        window.history.replaceState(window.history.state, '', returnUrl.pathname + returnUrl.search + returnUrl.hash);
        onRequireLogin(`Sign in to message ${tenant.name} directly.`);
      }
      return;
    }
    setIsContactModalOpen(true);
  };

  const moveInDateFormatted = formatDate(listing.availableDate, locale);

  const openGalleryFromKeyboard = (event: React.KeyboardEvent<HTMLDivElement>) => {
    if (!listing.images.length || event.target !== event.currentTarget) return;
    if (event.key !== 'Enter' && event.key !== ' ') return;
    event.preventDefault();
    setIsLightboxOpen(true);
  };

  // Amenities list matching screenshot 4 / screenshot 8
  const defaultAmenities = listing.amenities.map(label=>({label}));

  return (
    <div className="min-h-screen bg-white text-slate-900 pb-[calc(10rem+env(safe-area-inset-bottom))] sm:pb-28 text-left">
      {/* 1. Clean Top Header Bar with Back Arrow, Title, Share & Heart icons */}
      <header className="bg-white border-b border-slate-200/80 px-3 sm:px-4 h-16 flex items-center justify-between gap-2">
        <div className="flex items-center gap-2 sm:gap-3 min-w-0">
          <button
            type="button"
            onClick={onBack}
            className="min-w-11 min-h-11 inline-flex items-center justify-center rounded-xl text-slate-800 hover:bg-slate-100 hover:text-slate-950 cursor-pointer shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--color-primary)]"
            aria-label="Back"
          >
            <ArrowLeft className="w-5 h-5 stroke-[2.2]" aria-hidden="true" />
          </button>
          <h1 className="text-base sm:text-lg font-bold text-slate-900 truncate">
            {listing.title}
          </h1>
        </div>

        <div className="flex items-center gap-1 shrink-0">
          <button
            type="button"
            onClick={handleShare}
            className="min-w-11 min-h-11 inline-flex items-center justify-center rounded-xl text-slate-700 hover:bg-slate-100 hover:text-slate-900 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--color-primary)]"
            aria-label="Share"
          >
            {copied ? <Check className="w-5 h-5 text-emerald-600" aria-hidden="true" /> : <Share2 className="w-5 h-5 stroke-[1.8]" aria-hidden="true" />}
          </button>
          <button
            type="button"
            onClick={() => onToggleSave(listing.id)}
            aria-pressed={isSaved}
            className="min-w-11 min-h-11 inline-flex items-center justify-center rounded-xl text-slate-700 hover:bg-slate-100 hover:text-rose-600 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--color-primary)]"
            aria-label={isSaved ? 'Remove from saved' : 'Save'}
          >
            <Heart className={`w-5 h-5 stroke-[1.8] ${isSaved ? 'fill-rose-500 text-rose-500' : ''}`} aria-hidden="true" />
          </button>
        </div>
      </header>

      {/* Main Container */}
      <main className="r8-motion-page max-w-3xl mx-auto px-4 sm:px-6 pt-3 space-y-6">
        {/* Photo Gallery (Swipeable carousel / Aspect 4:3 or 16:9, Screenshot 8) */}
        <div 
          className="relative aspect-[4/3] sm:aspect-[16/10] w-full rounded-2xl overflow-hidden bg-slate-100 border border-slate-200/70 shadow-sm group cursor-pointer outline-none focus-visible:ring-2 focus-visible:ring-indigo-600 focus-visible:ring-offset-2"
          onClick={() => listing.images.length && setIsLightboxOpen(true)}
          onKeyDown={openGalleryFromKeyboard}
          role={listing.images.length ? 'button' : undefined}
          tabIndex={listing.images.length ? 0 : undefined}
          aria-label={listing.images.length ? (locale === 'pl' ? 'Otwórz galerię zdjęć' : 'Open photo gallery') : undefined}
        >
          {!!listing.images.length && !photoLoaded[activePhotoIdx] && (
            <div className="absolute inset-0 bg-slate-200 animate-pulse motion-reduce:animate-none z-0 flex items-center justify-center">
              <div className="w-8 h-8 rounded-full border-2 border-indigo-200 border-t-indigo-600 animate-spin motion-reduce:animate-none opacity-50" />
            </div>
          )}
          <ListingPhoto
            locale={locale}
            src={listing.images[activePhotoIdx] || listing.images[0]}
            alt={listing.title}
            onLoad={() => setPhotoLoaded((prev) => ({ ...prev, [activePhotoIdx]: true }))}
            className="w-full h-full object-cover transition-transform duration-300 motion-reduce:transition-none group-hover:scale-102"
            onError={() => setPhotoLoaded((prev) => ({ ...prev, [activePhotoIdx]: true }))}
          />

          {/* Top Left: Status badge or Example listing */}
          <div className="absolute top-3 left-3 z-10 flex items-center gap-1.5">
            {isLocked ? (
              <span className="px-2.5 py-1 text-xs font-bold rounded-lg bg-amber-600 text-white shadow-sm border border-amber-700 flex items-center gap-1.5 animate-pulse motion-reduce:animate-none">
                <Clock className="w-3.5 h-3.5 text-white" aria-hidden="true" />
                <span>Held (EarlyLock)</span>
              </span>
            ) : isDemo ? (
              <span className="px-2.5 py-1 text-xs font-bold rounded-lg bg-slate-900/90 text-white shadow-sm border border-slate-700 backdrop-blur-xs">
                Example listing
              </span>
            ) : (
              <span className="px-2.5 py-1 text-xs font-semibold rounded-lg bg-white/95 text-slate-800 shadow-sm border border-slate-200/60 backdrop-blur-xs">
                {availabilityState(listing, locale).title}
              </span>
            )}
          </div>

          {/* Top Right: Expand / Lightbox icon */}
          <div hidden={!listing.images.length} className="absolute top-3 right-3 z-10">
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                setIsLightboxOpen(true);
              }}
              className="w-8 h-8 rounded-full bg-white/90 hover:bg-white text-slate-700 flex items-center justify-center shadow-md cursor-pointer transition-colors"
              aria-label="View photos fullscreen"
            >
              <Maximize2 className="w-4 h-4" />
            </button>
          </div>

          {/* Navigation Arrows */}
          {listing.images.length > 1 && (
            <>
              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  setActivePhotoIdx((prev) => (prev === 0 ? listing.images.length - 1 : prev - 1));
                }}
                className="absolute left-3 top-1/2 -translate-y-1/2 w-8 h-8 rounded-full bg-white/90 hover:bg-white text-slate-800 flex items-center justify-center shadow-md cursor-pointer transition-transform hover:scale-105"
                aria-label="Previous"
              >
                <ChevronLeft className="w-4 h-4 stroke-[2.5]" />
              </button>
              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  setActivePhotoIdx((prev) => (prev === listing.images.length - 1 ? 0 : prev + 1));
                }}
                className="absolute right-3 top-1/2 -translate-y-1/2 w-8 h-8 rounded-full bg-white/90 hover:bg-white text-slate-800 flex items-center justify-center shadow-md cursor-pointer transition-transform hover:scale-105"
                aria-label="Next"
              >
                <ChevronRight className="w-4 h-4 stroke-[2.5]" />
              </button>
            </>
          )}

          {/* Photo Counter */}
          <div hidden={!listing.images.length} className="absolute bottom-3 right-3 z-10 px-2.5 py-0.5 rounded-md bg-black/60 text-white text-xs font-semibold backdrop-blur-xs">
            {activePhotoIdx + 1}/{listing.images.length}
          </div>
        </div>

        {/* Keep author-reported registration separate from landlord-confirmed advertising permission. */}
        <div className="flex flex-wrap items-center gap-2 pt-1">
          {isDemo && (
            <span className="inline-flex items-center px-2.5 py-1 rounded-md text-xs font-bold bg-slate-100 text-slate-700 border border-slate-300">
              Example listing
            </span>
          )}
          {listing.meldunekAllowed && (
            <span className="inline-flex items-center px-2.5 py-1 rounded-md text-xs font-medium bg-slate-50 text-slate-700 border border-slate-200">
              {locale === 'pl' ? 'Meldunek · wg autora' : 'Meldunek · author reported'}
            </span>
          )}
          {listing.landlordApproved && (
            <span className="inline-flex items-center px-2.5 py-1 rounded-md text-xs font-medium bg-emerald-50 text-emerald-800 border border-emerald-100">
              Permission to advertise confirmed
            </span>
          )}
        </div>

        {/* Main Title & Location (Screenshot 8) */}
        <div className="space-y-1.5">
          <h2 className="text-2xl sm:text-3xl font-extrabold text-slate-900 tracking-tight leading-tight">
            {listing.title}
          </h2>
          <div className="flex items-center gap-1.5 text-xs sm:text-sm text-slate-600">
            <MapPin className="w-4 h-4 text-slate-600 shrink-0" aria-hidden="true" />
            <span>{listing.district}, {listing.city}</span>
          </div>
          {formatSchoolDistance(listing.distanceToCampus, locale) && (
            <div className="inline-flex items-center px-2.5 py-1 rounded-md bg-slate-100 text-slate-700 text-xs font-medium">
              {formatSchoolDistance(listing.distanceToCampus, locale)}
            </div>
          )}
        </div>

        <AvailabilityBanner listing={listing} locale={locale} />

        {/* 4-Box Quick Specs Grid (Screenshot 8: Room type, Size, Floor, Furnished) */}
        <div className="grid grid-cols-2 rounded-2xl border border-slate-200/90 divide-x divide-y divide-slate-200/90 overflow-hidden bg-white text-xs">
          <div className="p-3.5 space-y-0.5">
            <span className="text-slate-500 font-normal">Room type</span>
            <div className="text-sm font-bold text-slate-900">{listing.roomType}</div>
          </div>
          <div className="p-3.5 space-y-0.5">
            <span className="text-slate-500 font-normal">Size</span>
            <div className="text-sm font-bold text-slate-900">{listing.squareMeters} m²</div>
          </div>
          <div className="p-3.5 space-y-0.5">
            <span className="text-slate-500 font-normal">Floor</span>
            <div className="text-sm font-bold text-slate-900">{listing.floor || (locale==='pl'?'Nie podano':'Not provided')}</div>
          </div>
          <div className="p-3.5 space-y-0.5">
            <span className="text-slate-500 font-normal">Furnished</span>
            <div className="text-sm font-bold text-slate-900">{listing.isFurnished ? 'Yes' : 'No'}</div>
          </div>
        </div>

        {/* Price & Deposit Summary Line */}
        <div className="flex items-baseline justify-between pt-1">
          <div>
            <span className="text-2xl font-black text-slate-900 tnum">
              {formatPLN(knownMonthlyCost(listing), locale)}
            </span>
            <span className="text-slate-500 text-sm font-normal">/mo</span>
          </div>
          <span className="text-slate-500 text-xs font-medium">
            {locale === 'pl' ? 'Kaucja' : 'Deposit'} {formatPLN(listing.depositPLN, locale)}
          </span>
        </div>

        <p className="text-xs text-slate-500">{locale==='pl'?'Czynsz + opłaty administracyjne.':'Rent + administration.'} {billsLabel(listing.billsMode || (listing.billsIncluded ? 'included' : undefined), listing.fixedBillsPLN, locale)}</p>
        {/* Lease Takeover Action Hub */}
        <div className="p-4 sm:p-5 rounded-2xl bg-white border border-slate-200 shadow-xs space-y-3 my-2">
          <div className="flex flex-wrap items-center justify-between gap-x-3 gap-y-2">
            <div className="flex items-center gap-2 min-w-0">
              <span className="w-2 h-2 shrink-0 rounded-full bg-emerald-500" />
              <h3 className="text-sm font-bold text-slate-900">
                {locale === 'pl' ? 'Skontaktuj się w sprawie pokoju' : 'Contact the tenant'}
              </h3>
            </div>
            <span className="inline-flex shrink-0 items-center gap-1 whitespace-nowrap text-[10px] leading-4 font-semibold text-indigo-700 bg-indigo-50 px-2 py-0.5 rounded-full">
              {locale === 'pl' ? 'Bez prowizji' : 'Zero Broker Fees'}
            </span>
          </div>

          {/* Primary Action Buttons */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
            <button
              type="button"
              onClick={handleMessageClick}
              className="min-h-11 px-3 py-2.5 rounded-xl text-xs sm:text-sm font-bold flex items-center justify-center gap-2 bg-indigo-600 hover:bg-indigo-700 text-white shadow-xs transition-all active:scale-98 cursor-pointer"
            >
              <MessageSquare className="w-4 h-4 text-indigo-100" />
              <span>{locale === 'pl' ? `Napisz do: ${tenant.name.split(' ')[0]}` : `Message ${tenant.name.split(' ')[0]}`}</span>
            </button>

            <button
              type="button"
              onClick={() => setIsAIChatOpen(true)}
              className="min-h-11 px-3 py-2.5 rounded-xl text-xs sm:text-sm font-bold flex items-center justify-center gap-2 bg-indigo-50 hover:bg-indigo-100 text-indigo-950 border border-indigo-200 transition-all active:scale-98 cursor-pointer shadow-xs"
            >
              <span>{locale === 'pl' ? 'Zapytaj Onlo o ten pokój' : 'Ask Onlo about this room'}</span>
            </button>
          </div>

          {!isDemo && canRequestTakeover(listing) && <button type="button" onClick={openRequestConversation} disabled={inquiryPending} aria-busy={inquiryPending} className="min-h-11 text-left text-xs font-semibold text-indigo-600 hover:text-indigo-800 cursor-pointer disabled:opacity-60">{inquiryPending ? (locale === 'pl' ? 'Otwieranie wiadomości…' : 'Opening messages…') : (locale==='pl'?'Złóż wniosek w Wiadomościach':'Request takeover in Messages')}</button>}
          {requestError && <p role="alert">{requestError}</p>}
          {/* Direct Matching Notice */}
          <div className="pt-2 border-t border-indigo-100/60 text-[11px] text-slate-500 flex items-center justify-between gap-2">
            <span>{locale === 'pl' ? 'Kontakt bezpośrednio z najemcą i właścicielem.' : 'Connect directly with the tenant and landlord.'}</span>
          </div>
        </div>

        <JourneyRoadmap locale={locale} activeStep={0} compact heading={locale === 'pl' ? 'Co dalej?' : 'What happens next?'} />

        <ReportListing listingId={listing.id} locale={locale} onRequireLogin={onRequireLogin}/>
        <div className="border-t border-slate-100 my-4" />

        {/* "About this place" Section (Screenshot 4) */}
        <div className="space-y-2">
          <h3 className="text-lg font-bold text-slate-900">About this place</h3>
          <p className="text-sm text-slate-600 leading-relaxed">
            {listing.description || (locale==='pl'?'Zapytaj autora o szczegóły.':'Ask the author for details.')}
          </p>
        </div>

        <div className="border-t border-slate-100 my-4" />

        {/* Current Tenant Card (Screenshot 4: Avatar circle with initials, Name, Current tenant pill, subtitle) */}
        <div className="flex items-center gap-3.5 py-1">
          <div className="w-11 h-11 rounded-full bg-indigo-50 text-indigo-700 font-bold flex items-center justify-center text-sm shrink-0">
            {tenant.name.split(' ').map((n: string) => n[0]).join('') || 'MS'}
          </div>
          <div className="space-y-0.5">
            <div className="flex items-center gap-2">
              <span className="font-bold text-slate-900 text-sm">{tenant.name}</span>
              <span className="px-2 py-0.5 rounded-full text-[11px] font-medium bg-emerald-50 text-emerald-700">
                Current tenant
              </span>
            </div>
            <p className="text-xs text-slate-500">
              {tenant.reasonForLeaving || ''}
            </p>
          </div>
        </div>

        <div className="border-t border-slate-100 my-4" />

        {/* "What's included" 2-column Checkmark List (Screenshot 4) */}
        <div className="space-y-3">
          <h3 className="text-lg font-bold text-slate-900">What's included</h3>
          <div className="grid grid-cols-2 gap-y-2.5 gap-x-4 text-xs font-medium text-slate-700">
            {defaultAmenities.map((item, idx) => (
              <div key={idx} className="flex items-center gap-2">
                <Check className="w-4 h-4 text-emerald-600 shrink-0" />
                <span>{item.label}</span>
              </div>
            ))}
          </div>
        </div>

        <div className="border-t border-slate-100 my-4" />

        {/* "Nearby" transit & university list (Screenshot 4) */}
        <div className="space-y-3">
          <h3 className="text-lg font-bold text-slate-900">Nearby</h3>
          <div className="space-y-2.5 text-xs text-slate-700">
            <div className="flex items-center justify-between py-1 border-b border-slate-100">
              <span className="font-medium text-slate-800">{listing.universitiesNearby.join(", ") || (locale==="pl"?"Uczelnie: nie podano":"Universities: not provided")}</span>
              <span className="text-slate-500">—</span>
            </div>
            <div className="flex items-center justify-between py-1 border-b border-slate-100">
              <span className="font-medium text-slate-800">{listing.transitNearby || (locale==="pl"?"Transport: nie podano":"Transport: not provided")}</span>
              <span className="text-slate-500">—</span>
            </div>
            <div className="flex items-center justify-between py-1 border-b border-slate-100">
              <span className="font-medium text-slate-800">{locale==="pl"?"Sprawdź dojazd dla swojego adresu":"Check your route for this address"}</span>
              <span className="text-slate-500">—</span>
            </div>
          </div>
        </div>

        {/* "How the takeover works" Accordion (Screenshot 4) */}
        <div className="rounded-xl border border-slate-200/90 overflow-hidden bg-white">
          <button
            type="button"
            aria-expanded={isTakeoverFaqOpen}
            onClick={() => setIsTakeoverFaqOpen(!isTakeoverFaqOpen)}
            className="w-full min-h-11 p-4 flex items-center justify-between text-left text-xs sm:text-sm font-semibold text-slate-900 hover:bg-slate-50 transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--color-primary)] focus-visible:ring-inset"
          >
            <span>{locale === 'pl' ? 'Jak działa przejęcie najmu' : 'How the takeover works'}</span>
            <ChevronDown className={`w-4 h-4 text-slate-600 transition-transform ${isTakeoverFaqOpen ? 'rotate-180' : ''}`} aria-hidden="true" />
          </button>
          {isTakeoverFaqOpen && (
            <div className="p-4 pt-1 text-xs text-slate-600 leading-relaxed border-t border-slate-100 space-y-2 bg-slate-50/50">
              <p>
                1. <strong>{locale === 'pl' ? 'Decyzja właściciela' : 'Landlord review'}</strong>: {listing.landlordApproved
                  ? locale === 'pl' ? 'Właściciel potwierdził zgodę na ogłoszenie. Każdego kandydata ocenia osobno.' : 'The landlord has confirmed permission to advertise. They still review each applicant separately.'
                  : locale === 'pl' ? 'Właściciel nie potwierdził jeszcze zgody na ogłoszenie. Poproś o potwierdzenie.' : 'Permission to advertise has not been confirmed by the landlord. Ask for confirmation before relying on the listing.'}
              </p>
              <p>
                2. <strong>{locale === 'pl' ? 'Bez prowizji pośrednika' : 'No broker commission'}</strong>: {locale === 'pl' ? 'Warunki przejęcia ustalasz bezpośrednio z najemcą i właścicielem.' : 'Arrange the takeover terms directly with the tenant and landlord.'}
              </p>
              <p>
                3. <strong>{locale === 'pl' ? 'Meldunek' : 'Address registration (meldunek)'}</strong>: {listing.meldunekAllowed
                  ? locale === 'pl' ? 'Autor ogłoszenia podaje, że meldunek jest możliwy. Potwierdź wymagania i umowę z właścicielem.' : 'The listing author says registration is possible. Confirm the requirements and agreement with the landlord.'
                  : locale === 'pl' ? 'Zapytaj właściciela, czy meldunek jest możliwy i jakie dokumenty może udostępnić.' : 'Ask the landlord whether registration is possible and what documents they can provide.'}
              </p>
              <p className="pt-1 text-[11px] text-slate-500 italic">
                {locale === 'pl'
                  ? 'Relok8 łączy przyszłych najemców, obecnych najemców i właścicieli. Umowy i kaucje strony ustalają bezpośrednio między sobą.'
                  : 'Relok8 connects incoming renters, outgoing tenants and landlords. Tenancy contracts and deposits are settled directly between participants.'}
              </p>
            </div>
          )}
        </div>
      </main>

      {/* Fixed Sticky Bottom Bar with Elevated Shadow and Mobile-First Buttons */}
      <div className="fixed bottom-0 left-0 right-0 z-40 bg-white/95 backdrop-blur-md border-t border-slate-200/90 px-3 sm:px-4 pt-2.5 flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between shadow-[0_-4px_20px_rgba(0,0,0,0.08)] pb-[calc(0.75rem+env(safe-area-inset-bottom))]">
        <div className="text-left min-w-0 flex-1">
          <div className="text-base sm:text-lg font-black text-slate-900 tnum leading-tight">
            {formatPLN(knownMonthlyCost(listing), locale)}<span className="text-xs font-normal text-slate-500">/mo</span>
          </div>
          <div className="text-[11px] text-slate-500 font-medium">
            {timingLabels(listing.occupancyStatus, locale).date}: {moveInDateFormatted}
          </div>
        </div>

        <div className="grid grid-cols-2 gap-2 w-full min-w-0 sm:w-auto sm:flex sm:shrink-0">
          {/* Onlo AI Proxy Chat Button */}
          <button
            type="button"
            onClick={() => setIsAIChatOpen(true)}
            className="inline-flex min-w-0 min-h-11 justify-center items-center gap-1.5 px-2 sm:px-3 py-2 rounded-xl bg-indigo-50 hover:bg-indigo-100 text-indigo-900 border border-indigo-200 text-xs font-semibold transition-all active:scale-95 cursor-pointer"
          >
            <span>{locale === 'pl' ? 'Zapytaj Onlo' : 'Ask Onlo'}</span>
          </button>

          {/* Message Tenant Button */}
          <button
            type="button"
            onClick={handleMessageClick}
            className="min-w-0 min-h-11 px-2 sm:px-6 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-700 active:scale-95 text-white font-semibold text-xs sm:text-sm transition-all shadow-sm cursor-pointer flex items-center justify-center gap-1.5"
          >
            <MessageSquare className="w-4 h-4 shrink-0 text-indigo-100" />
            <span className="truncate">{locale === 'pl' ? `Napisz do: ${tenant.name.split(' ')[0]}` : `Message ${tenant.name.split(' ')[0]}`}</span>
          </button>
        </div>
      </div>

      {/* Lightbox Modal */}
      <ImageLightbox
        locale={locale}
        images={listing.images}
        initialIndex={activePhotoIdx}
        isOpen={isLightboxOpen}
        onClose={() => setIsLightboxOpen(false)}
        title={listing.title}
      />

      {/* AI Proxy Chat Modal */}
      <AIProxyChatModal
        isOpen={isAIChatOpen}
        onClose={() => setIsAIChatOpen(false)}
        listing={listing}
        locale={locale}
        onRequireLogin={() => {
          setIsAIChatOpen(false);
          onRequireLogin?.(
            locale === 'pl'
              ? 'Zaloguj się, aby zapytać Onlo o ten pokój.'
              : 'Sign in to ask Onlo about this room.'
          );
        }}
        onOpenContact={() => {
          setIsAIChatOpen(false);
          handleMessageClick();
        }}
      />

      <Dialog
        open={isContactModalOpen}
        onClose={() => setIsContactModalOpen(false)}
        title={`Message ${tenant.name}`}
        description={`Coordinate a viewing or introduce yourself for the takeover on ${listing.address}.`}
        closeLabel="Cancel"
        size="sm"
      >
        <div className="space-y-4">
          {currentUser && (
            <div className="rounded-xl border border-[var(--color-info-border)] bg-[var(--color-secondary)] px-3 py-2.5 text-xs text-slate-700">
              <span className="font-bold text-slate-900">Sending as {currentUser.name}</span>
              <span className="mt-1 block">
                Your profile name is visible only to authorized participants in this conversation.
              </span>
            </div>
          )}
          <form onSubmit={handleSendInquiry} className="space-y-4">
            <FormField label="Your message" htmlFor="listing-inquiry-message">
              <Textarea
                id="listing-inquiry-message"
                value={inquiryText}
                onChange={(e) => setInquiryText(e.target.value)}
                placeholder={`Hi ${tenant.name}, I'm interested in taking over your lease from ${moveInDateFormatted}...`}
                rows={4}
              />
            </FormField>

            {inquiryError && (
              <StatusMessage tone="error" title="Message not sent">
                <span>{inquiryError}</span>
                {inquiryError.toLowerCase().includes('name') && (
                  <button
                    type="button"
                    onClick={() => navigateTo(locale === 'pl' ? '/pl/account' : '/account')}
                    className="mt-2 block font-bold underline underline-offset-2"
                  >
                    Open Account settings
                  </button>
                )}
              </StatusMessage>
            )}

            <div className="flex gap-2">
              <Button variant="secondary" className="flex-1" onClick={() => setIsContactModalOpen(false)}>
                Cancel
              </Button>
              <Button
                type="submit"
                variant="primary"
                className="flex-1"
                loading={inquiryPending}
                loadingText="Sending…"
              >
                Send Message
              </Button>
            </div>
          </form>
        </div>
      </Dialog>
    </div>
  );
};

