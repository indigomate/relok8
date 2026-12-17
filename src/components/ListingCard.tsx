import React, { useEffect, useState } from 'react';
import { Calendar, ChevronLeft, ChevronRight, Clock, Heart, Home, MessageSquare } from 'lucide-react';
import { useConvex } from '../lib/convex/client';
import { isExampleListing, Listing } from '../types';
import { formatDate, formatPLN, SupportedLocale } from '../utils/formatters';
import { timingLabels } from '../utils/leaseTiming';
import { knownMonthlyCost } from '../utils/listingFlow';
import { formatSchoolDistance } from '../utils/schoolDistance';
import { AvailabilityBanner } from './AvailabilityBanner';
import { OnloAvatar } from './OnloAvatar';

interface ListingCardProps {
  listing: Listing;
  isSaved?: boolean;
  onToggleSave?: (id: string, e?: React.MouseEvent) => void;
  onSelectListing: (listing: Listing) => void;
  onOpenMessage?: (listing: Listing, e: React.MouseEvent) => void;
  onOpenAIChat?: (listing: Listing, e: React.MouseEvent) => void;
  locale?: SupportedLocale;
}

export const ListingCard: React.FC<ListingCardProps> = ({
  listing,
  isSaved = false,
  onToggleSave,
  onSelectListing,
  onOpenMessage,
  onOpenAIChat,
  locale = 'en',
}) => {
  const FALLBACK_ROOM_IMAGE = '';

  const [currentImgIndex, setCurrentImgIndex] = useState(0);
  const [imgSrc, setImgSrc] = useState<string>(() => {
    const raw = listing.images?.[0];
    return raw && typeof raw === 'string' && raw.trim().length > 0 ? raw : FALLBACK_ROOM_IMAGE;
  });
  const [isLoading, setIsLoading] = useState(true);
  const [hasError, setHasError] = useState(!listing.images?.[0]);

  const convex = useConvex();

  useEffect(() => {
    const candidate = listing.images?.[currentImgIndex] || listing.images?.[0];
    if (candidate && typeof candidate === 'string' && candidate.trim().length > 0) {
      setImgSrc(candidate);
      setHasError(false);
      setIsLoading(true);
    } else {
      setImgSrc(FALLBACK_ROOM_IMAGE);
      setHasError(false);
      setIsLoading(true);
    }
  }, [currentImgIndex, listing.images]);

  useEffect(() => {
    const timer = setTimeout(() => {
      setIsLoading(false);
    }, 1000);
    return () => clearTimeout(timer);
  }, [imgSrc]);

  const handleImageLoad = () => {
    setIsLoading(false);
    setHasError(false);
  };

  const handleImageError = () => {
    setIsLoading(false);
    if (imgSrc !== FALLBACK_ROOM_IMAGE) {
      setImgSrc(FALLBACK_ROOM_IMAGE);
    } else {
      setHasError(true);
    }
  };

  const convexDoc = convex.db.listings.find((l) => l._id === listing.id);
  const isLocked = Boolean(convexDoc?.isLocked && convexDoc.lockedUntil && convexDoc.lockedUntil > Date.now());
  const [secondsLeft, setSecondsLeft] = useState<number | null>(null);

  useEffect(() => {
    if (!isLocked || !convexDoc?.lockedUntil) {
      setSecondsLeft(null);
      return;
    }
    const update = () => {
      const left = Math.max(0, Math.floor((convexDoc.lockedUntil! - Date.now()) / 1000));
      setSecondsLeft(left);
    };
    update();
    const interval = setInterval(update, 1000);
    return () => clearInterval(interval);
  }, [isLocked, convexDoc?.lockedUntil]);

  const touchStartXRef = React.useRef<number | null>(null);
  const touchStartYRef = React.useRef<number | null>(null);

  const handleTouchStart = (e: React.TouchEvent) => {
    touchStartXRef.current = e.touches[0].clientX;
    touchStartYRef.current = e.touches[0].clientY;
  };

  const handleTouchEnd = (e: React.TouchEvent) => {
    if (touchStartXRef.current === null || touchStartYRef.current === null) return;
    const diffX = e.changedTouches[0].clientX - touchStartXRef.current;
    const diffY = e.changedTouches[0].clientY - touchStartYRef.current;

    if (Math.abs(diffX) > 35 && Math.abs(diffX) > Math.abs(diffY) * 1.2) {
      if (!listing.images || listing.images.length <= 1) return;
      setIsLoading(true);
      if (diffX < 0) {
        setCurrentImgIndex((prev) => (prev === listing.images.length - 1 ? 0 : prev + 1));
      } else {
        setCurrentImgIndex((prev) => (prev === 0 ? listing.images.length - 1 : prev - 1));
      }
    }

    touchStartXRef.current = null;
    touchStartYRef.current = null;
  };

  const handlePrevImg = (e: React.MouseEvent) => {
    e.stopPropagation();
    e.preventDefault();
    if (!listing.images || listing.images.length <= 1) return;
    setIsLoading(true);
    setCurrentImgIndex((prev) => (prev === 0 ? listing.images.length - 1 : prev - 1));
  };

  const handleNextImg = (e: React.MouseEvent) => {
    e.stopPropagation();
    e.preventDefault();
    if (!listing.images || listing.images.length <= 1) return;
    setIsLoading(true);
    setCurrentImgIndex((prev) => (prev === listing.images.length - 1 ? 0 : prev + 1));
  };

  const handleHeartClick = (e: React.MouseEvent) => {
    e.stopPropagation();
    e.preventDefault();
    if (onToggleSave) {
      onToggleSave(listing.id, e);
    }
  };

  const leaseEndDateFormatted = formatDate(listing.leaseEndDate, locale);
  const isDemo = isExampleListing(listing);

  return (
    <article
      className="r8-motion-card group relative rounded-2xl bg-white border border-slate-200/90 hover:border-slate-300 transition-all duration-200 hover:shadow-md overflow-hidden flex flex-col justify-between text-left focus-within:ring-2 focus-within:ring-[var(--color-primary)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--color-primary)]"
      tabIndex={0}
      aria-label={`Open listing: ${listing.title}`}
      onClick={() => onSelectListing(listing)}
      onKeyDown={(e) => {
        if (e.target !== e.currentTarget || (e.key !== 'Enter' && e.key !== ' ')) return;
        e.preventDefault();
        onSelectListing(listing);
      }}
    >
      {/* Photo Container */}
      <div
        className="relative aspect-[4/3] w-full overflow-hidden bg-slate-100 touch-pan-y"
        onTouchStart={handleTouchStart}
        onTouchEnd={handleTouchEnd}
      >
        {isLoading && !hasError && (
          <div className="absolute inset-0 bg-slate-200 animate-pulse motion-reduce:animate-none z-0 flex items-center justify-center pointer-events-none">
            <div className="w-6 h-6 rounded-full border-2 border-indigo-200 border-t-indigo-600 animate-spin motion-reduce:animate-none opacity-60" />
          </div>
        )}

        {hasError ? (
          <div className="w-full h-full flex flex-col items-center justify-center bg-slate-100 text-slate-600 p-4 select-none">
            <div className="w-10 h-10 rounded-2xl bg-slate-200 flex items-center justify-center text-slate-600 mb-2">
              <Home className="w-5 h-5 stroke-[1.8]" aria-hidden="true" />
            </div>
            <span className="text-xs font-bold text-slate-700 text-center truncate max-w-[90%]">
              {listing.title || 'Student Room'}
            </span>
            <span className="text-[11px] text-slate-600 mt-0.5">
              {listing.district || listing.city} · {listing.roomType}
            </span>
          </div>
        ) : (
          <img
            key={imgSrc}
            src={imgSrc}
            alt={`${listing.title} - ${listing.roomType} in ${listing.district}, ${listing.city} Poland`}
            loading="lazy"
            decoding="async"
            width="400"
            height="300"
            onLoad={handleImageLoad}
            onError={handleImageError}
            className={`w-full h-full object-cover group-hover:scale-102 transition-transform duration-300 motion-reduce:transition-none ${
              isLoading ? 'opacity-0' : 'opacity-100'
            }`}
          />
        )}

        <div className="absolute top-3 left-3 right-14 z-10 pointer-events-none select-none flex items-center gap-1.5">
          {isLocked ? (
            <span className="px-2.5 py-1 text-xs font-bold rounded-lg bg-amber-600 text-white shadow-sm border border-amber-700 flex items-center gap-1.5 animate-pulse motion-reduce:animate-none">
              <Clock className="w-3.5 h-3.5 text-white" aria-hidden="true" />
              <span className="tnum">
                Held: {secondsLeft !== null ? `${Math.floor(secondsLeft / 60)}:${(secondsLeft % 60).toString().padStart(2, '0')}` : '15m'}
              </span>
            </span>
          ) : isDemo ? (
            <span className="px-2.5 py-1 text-xs font-bold rounded-lg bg-slate-900/90 text-white shadow-sm border border-slate-700 backdrop-blur-xs">
              Example listing
            </span>
          ) : (
            <AvailabilityBanner listing={listing} locale={locale} compact />
          )}
        </div>

        {/* Save button sits cleanly above the stretched card link via z-20 */}
        <button
          type="button"
          onClick={handleHeartClick}
          aria-pressed={isSaved}
          aria-label={isSaved ? 'Remove from saved' : 'Save listing'}
          className="r8-motion-favorite relative z-20 float-right m-3 w-11 h-11 rounded-full bg-white/95 hover:bg-white text-slate-700 hover:text-rose-600 flex items-center justify-center shadow-md transition-all active:scale-95 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--color-primary)] cursor-pointer"
          style={{ position: 'absolute', top: 0, right: 0 }}
        >
          <Heart
            aria-hidden="true"
            className={`w-4 h-4 transition-colors ${
              isSaved ? 'fill-rose-500 text-rose-500' : 'text-slate-700'
            }`}
          />
        </button>

        {listing.images.length > 1 && (
          <>
            <button
              type="button"
              onClick={handlePrevImg}
              aria-label="Previous photo"
              className="absolute left-2.5 top-1/2 -translate-y-1/2 z-20 w-10 h-10 rounded-full bg-white/95 hover:bg-white text-slate-800 flex items-center justify-center shadow-md transition-opacity cursor-pointer hover:scale-105 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--color-primary)]"
            >
              <ChevronLeft className="w-4 h-4 stroke-[2.5]" aria-hidden="true" />
            </button>
            <button
              type="button"
              onClick={handleNextImg}
              aria-label="Next photo"
              className="absolute right-2.5 top-1/2 -translate-y-1/2 z-20 w-10 h-10 rounded-full bg-white/95 hover:bg-white text-slate-800 flex items-center justify-center shadow-md transition-opacity cursor-pointer hover:scale-105 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--color-primary)]"
            >
              <ChevronRight className="w-4 h-4 stroke-[2.5]" aria-hidden="true" />
            </button>
          </>
        )}

        {listing.images.length > 1 && (
          <div className="absolute bottom-2.5 right-3 z-10 pointer-events-none px-2 py-0.5 rounded-md bg-black/70 text-white text-[11px] font-semibold backdrop-blur-xs tnum">
            {currentImgIndex + 1}/{listing.images.length}
          </div>
        )}
      </div>

      {/* Card Content */}
      <div className="p-4 flex flex-col justify-between flex-1 gap-3">
        <div className="space-y-1.5">
          <h3 className="font-bold text-slate-900 text-[17px] leading-snug line-clamp-1">
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                onSelectListing(listing);
              }}
              className="text-left hover:text-[var(--color-primary-text)] focus-visible:outline-none after:absolute after:inset-0 after:z-0 cursor-pointer"
            >
              {listing.title}
            </button>
          </h3>

          <p className="text-xs font-medium text-slate-600">
            {listing.district}, {listing.city}
          </p>

          <div className="flex items-center gap-1.5 text-xs text-slate-700 font-medium pt-0.5">
            <Calendar className="w-3.5 h-3.5 text-slate-600 shrink-0" aria-hidden="true" />
            <span>
              {timingLabels(listing.occupancyStatus, locale).end}: {leaseEndDateFormatted}
            </span>
          </div>

          <p className="text-xs text-slate-600 font-normal">
            {listing.squareMeters} m² · {listing.roomType} ·{' '}
            {listing.isFurnished
              ? locale === 'pl'
                ? 'Umeblowane'
                : 'Furnished'
              : locale === 'pl'
                ? 'Nieumeblowane'
                : 'Unfurnished'}
          </p>

          {(listing.commuteNote || formatSchoolDistance(listing.distanceToCampus, locale)) && (
            <p className="text-xs text-slate-600 font-normal leading-snug">
              {listing.commuteNote || formatSchoolDistance(listing.distanceToCampus, locale)}
            </p>
          )}

          <div className="flex flex-wrap items-center gap-1.5 pt-1.5">
            {isDemo && (
              <span className="inline-flex items-center px-2 py-0.5 rounded-md text-[11px] font-bold bg-slate-100 text-slate-700 border border-slate-300">
                Example listing
              </span>
            )}
            {listing.meldunekAllowed && (
              <span className="inline-flex items-center px-2.5 py-1 rounded-md text-[11px] font-medium bg-emerald-50 text-emerald-800 border border-emerald-200">
                Meldunek OK
              </span>
            )}
            {listing.billsIncluded && (
              <span className="inline-flex items-center px-2.5 py-1 rounded-md text-[11px] font-medium bg-slate-100 text-slate-700">
                Bills included
              </span>
            )}
            {listing.landlordApproved && (
              <span className="inline-flex items-center px-2.5 py-1 rounded-md text-[11px] font-medium bg-emerald-50 text-emerald-800 border border-emerald-200">
                Permission to advertise confirmed
              </span>
            )}
          </div>
        </div>

        <div className="pt-2.5 mt-1 border-t border-slate-100 flex items-baseline justify-between text-xs">
          <div>
            <span className="text-lg font-bold text-slate-900 tnum">
              {formatPLN(knownMonthlyCost(listing), locale)}
            </span>
            <span className="text-slate-600 font-normal">/mo</span>
          </div>
          <span className="text-slate-600 text-xs tnum">
            Deposit PLN {listing.depositPLN.toLocaleString()}
          </span>
        </div>

        <div className="relative z-20 grid grid-cols-2 gap-2 pt-1.5">
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              e.preventDefault();
              onOpenMessage?.(listing, e);
            }}
            aria-label="Message current tenant"
            className="min-h-11 py-2.5 px-3 rounded-xl text-xs font-bold flex items-center justify-center gap-1.5 bg-[var(--color-primary)] hover:bg-[var(--color-primary-hover)] text-white transition-all active:scale-95 cursor-pointer shadow-xs focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--color-primary)] focus-visible:ring-offset-1"
          >
            <MessageSquare className="w-3.5 h-3.5 text-indigo-100 shrink-0" aria-hidden="true" />
            <span className="truncate">{locale === 'pl' ? 'Napisz do lokatora' : 'Message tenant'}</span>
          </button>

          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              e.preventDefault();
              onOpenAIChat?.(listing, e);
            }}
            aria-label="Ask Onlo about this listing"
            className="min-h-11 py-2.5 px-3 rounded-xl text-xs font-bold flex items-center justify-center gap-1.5 bg-[var(--color-secondary)] hover:bg-[var(--color-secondary-hover)] text-indigo-950 border border-[var(--color-info-border)] transition-all active:scale-95 cursor-pointer shadow-xs focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--color-primary)] focus-visible:ring-offset-1"
          >
            <OnloAvatar size={16} variant="icon" />
            <span className="truncate">{locale === 'pl' ? 'Zapytaj Onlo' : 'Ask Onlo'}</span>
          </button>
        </div>
      </div>
    </article>
  );
};
