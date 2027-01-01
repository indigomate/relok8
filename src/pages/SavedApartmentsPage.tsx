import { ListingPhoto } from '../components/ListingPhoto';
import { knownMonthlyCost } from '../utils/listingFlow';
import React, { useState } from 'react';
import { Bookmark, ArrowLeft, Trash2, MapPin } from 'lucide-react';
import { Listing } from '../types';
import { formatPLN, SupportedLocale } from '../utils/formatters';
import { ConfirmDialog } from '../components/ui';

interface SavedApartmentsPageProps {
  savedListings: Listing[];
  unavailableSavedIds?: string[];
  loading?: boolean;
  onSelectListing: (listing: Listing) => void;
  onRemoveSaved: (id: string) => void;
  onClearAll: () => void | Promise<void>;
  onBrowseListings: () => void;
  showSignIn?: boolean;
  onRequireLogin?: () => void;
  locale?: SupportedLocale;
}

export const SavedApartmentsPage: React.FC<SavedApartmentsPageProps> = ({
  savedListings,
  unavailableSavedIds = [],
  loading = false,
  onSelectListing,
  onRemoveSaved,
  onClearAll,
  onBrowseListings,
  showSignIn = false,
  onRequireLogin,
  locale = 'en'
}) => {
  const [confirmClear, setConfirmClear] = useState(false);
  const [clearing, setClearing] = useState(false);
  const [clearError, setClearError] = useState<string | null>(null);
  const pl = locale === 'pl';
  const clearSaved = async () => {
    setClearing(true);
    setClearError(null);
    try {
      await onClearAll();
      setConfirmClear(false);
    } catch (error) {
      setClearError(error instanceof Error ? error.message : pl ? 'Nie udało się usunąć zapisanych ofert.' : 'Could not clear saved homes.');
    } finally {
      setClearing(false);
    }
  };
  return (
    <div className="min-h-dvh bg-slate-50 text-slate-900 pb-[calc(9rem+env(safe-area-inset-bottom))] md:pb-24 text-left font-sans">
      <div className="r8-motion-page w-full min-w-0 max-w-[1280px] mx-auto px-4 sm:px-6 pt-3 sm:pt-8 space-y-4 sm:space-y-6">
        
        {/* Header with back button */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-4 sm:pb-6 border-b border-slate-200">
          <div>
            <div className="flex items-center gap-2 mb-1.5">
              <button
                type="button"
                onClick={onBrowseListings}
                className="inline-flex min-h-11 items-center gap-1 text-xs text-indigo-600 hover:text-indigo-800 font-semibold cursor-pointer px-2 -ml-2 rounded-md hover:bg-indigo-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-600"
              >
                <ArrowLeft className="w-3.5 h-3.5" aria-hidden="true" />
                <span>{locale === 'pl' ? 'Wróć do pokoi' : 'All rooms'}</span>
              </button>
            </div>
            <h1 className="!text-[clamp(1.25rem,5.5vw,1.5rem)] !leading-tight font-bold text-slate-900 tracking-tight flex flex-wrap items-center gap-2">
              <Bookmark className="w-5 h-5 shrink-0 text-indigo-600 fill-indigo-600" />
              <span>{locale === 'pl' ? 'Zapisane pokoje' : 'Saved apartments'}</span>
              <span aria-live="polite" className="inline-flex items-center justify-center min-w-5 h-5 sm:w-7 sm:h-7 px-2 rounded-full bg-indigo-50 text-indigo-700 text-sm font-semibold tabular-nums">{savedListings.length + unavailableSavedIds.length}</span>
            </h1>
            <p className="text-xs text-slate-500 mt-0.5 hidden sm:block">
              {locale === 'pl' 
                ? 'Twoja lista zapisanych ofert cesji i pokoi studenckich w Polsce.'
                : 'Your shortlisted rooms, apartments and lease assignments across Poland.'}
            </p>
          </div>

          {savedListings.length + unavailableSavedIds.length > 0 && (
            <button
              type="button"
              onClick={() => { setClearError(null); setConfirmClear(true); }}
              className="inline-flex min-h-11 items-center gap-1.5 px-3 py-1.5 rounded-lg border border-slate-200 bg-white hover:bg-slate-100 text-xs font-semibold text-slate-600 transition-colors cursor-pointer self-start sm:self-auto focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-600"
            >
              <Trash2 className="w-3.5 h-3.5 text-slate-400" aria-hidden="true" />
              <span>{pl ? 'Usuń wszystkie zapisane' : 'Clear all saved'}</span>
            </button>
          )}
        </div>

        {/* Listings Grid or Empty State */}
        {loading ? <div role="status" className="rounded-2xl border border-slate-200 bg-white px-5 py-8 text-sm text-slate-600">
          {pl ? 'Ładowanie zapisanych ofert…' : 'Loading saved homes…'}
        </div> : savedListings.length === 0 && unavailableSavedIds.length === 0 ? (
          <div className="bg-white rounded-2xl border border-slate-200 px-5 py-6 sm:p-10 text-center w-full max-w-md mx-auto space-y-3 my-4 sm:my-8">
            <div className="w-11 h-11 sm:w-14 sm:h-14 rounded-xl bg-indigo-50 text-indigo-600 flex items-center justify-center mx-auto">
              <Bookmark className="w-7 h-7" />
            </div>
            <div className="space-y-1">
              <h2 className="!text-lg !leading-snug font-bold text-slate-900">{locale === 'pl' ? 'Nie masz jeszcze zapisanych pokoi' : 'No saved apartments yet'}</h2>
              <p className="!text-sm !leading-relaxed text-slate-500 max-w-[30ch] mx-auto">
                {locale === 'pl' ? 'Zapisuj ulubione oferty, aby łatwo do nich wrócić.' : 'Save your favourite rooms to find and compare them here.'}
              </p>
            </div>
            <div className="flex flex-col sm:flex-row gap-2 justify-center">
              {showSignIn && onRequireLogin && (
                <button
                  type="button"
                  onClick={onRequireLogin}
                  className="min-h-11 w-full sm:w-auto px-5 py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white font-semibold text-xs transition-colors cursor-pointer"
                >
                  {locale === 'pl' ? 'Zaloguj się, aby zapisywać' : 'Sign in to save homes'}
                </button>
              )}
              <button
                type="button"
                onClick={onBrowseListings}
                className="min-h-11 w-full sm:w-auto px-5 py-2.5 rounded-xl border border-indigo-200 bg-indigo-50 hover:bg-indigo-100 text-indigo-700 font-semibold text-xs transition-colors cursor-pointer"
              >
                {locale === 'pl' ? 'Przeglądaj pokoje' : 'Explore available rooms'}
              </button>
            </div>
          </div>
        ) : savedListings.length > 0 ? (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-5 sm:gap-6">
            {savedListings.map((listing) => (
              <div
                key={listing.id}
                className="r8-motion-card bg-white rounded-2xl border border-slate-200 overflow-hidden shadow-xs hover:shadow-md transition-all duration-200 flex flex-col justify-between group focus-within:ring-2 focus-within:ring-indigo-600"
              >
                {/* Photo & Actions */}
                <div className="relative aspect-[4/3] bg-slate-100 overflow-hidden">
                  <button type="button" onClick={() => onSelectListing(listing)} aria-label={pl ? `Otwórz ofertę: ${listing.title}` : `Open listing: ${listing.title}`} className="block w-full h-full cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-indigo-600">
                    <ListingPhoto
                      locale={locale}
                      src={listing.images[0]}
                      alt=""
                      className="w-full h-full object-cover motion-safe:group-hover:scale-[1.03] motion-safe:transition-transform motion-safe:duration-300"
                    />
                  </button>
                  <div className="pointer-events-none absolute top-3 left-3 px-2.5 py-1 rounded-full text-[11px] font-semibold bg-slate-950/75 text-white">
                    {listing.city} · {listing.roomType}
                  </div>
                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      onRemoveSaved(listing.id);
                    }}
                    className="absolute top-2 right-2 w-11 h-11 rounded-full bg-white/95 hover:bg-rose-50 text-slate-600 hover:text-rose-600 flex items-center justify-center transition-colors cursor-pointer shadow-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-600"
                    aria-label={pl ? `Usuń z zapisanych: ${listing.title}` : `Remove from saved: ${listing.title}`}
                  >
                    <Trash2 className="w-4 h-4" aria-hidden="true" />
                  </button>
                </div>

                {/* Card Info */}
                <div className="p-4 space-y-3 flex-1 flex flex-col justify-between">
                  <div className="space-y-1">
                    <h3 className="font-bold text-slate-900 text-sm line-clamp-1">
                      <button type="button" onClick={() => onSelectListing(listing)} className="text-left group-hover:text-indigo-600 transition-colors focus-visible:outline-none focus-visible:underline">{listing.title}</button>
                    </h3>
                    <div className="text-xs text-slate-500 flex items-center gap-1">
                      <MapPin className="w-3.5 h-3.5 text-indigo-600 shrink-0" />
                      <span className="truncate">{listing.address}</span>
                    </div>
                    <div className={`pt-1 flex items-center gap-2 text-[11px] font-medium ${listing.meldunekAllowed ? 'text-emerald-700' : 'text-slate-500'}`}>
                      <span>
                        {listing.meldunekAllowed
                          ? (locale === 'pl' ? '✓ Meldunek: według ogłoszenia dozwolony' : '✓ Address registration: reported allowed')
                          : (locale === 'pl' ? 'Meldunek: potwierdź z wynajmującym' : 'Address registration: confirm with landlord')}
                      </span>
                    </div>
                  </div>

                  <div className="pt-3 border-t border-slate-100 flex flex-wrap gap-2 items-center justify-between">
                    <div>
                      <span className="text-base font-extrabold text-slate-900 font-mono">
                        {formatPLN(knownMonthlyCost(listing), locale)}
                      </span>
                      <span className="text-xs text-slate-500"> {pl ? '/mies.' : '/mo'}</span>
                    </div>
                    <button
                      type="button"
                      onClick={() => onSelectListing(listing)}
                      className="min-h-11 px-3 py-1.5 rounded-lg bg-indigo-50 hover:bg-indigo-100 text-indigo-700 text-xs font-semibold cursor-pointer transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-600"
                    >
                      {pl ? 'Zobacz szczegóły' : 'View details'} →
                    </button>
                  </div>
                </div>

              </div>
            ))}
          </div>
        ) : null}

        {unavailableSavedIds.length > 0 && <section className="rounded-2xl border border-slate-200 bg-white p-4 sm:p-5" aria-label={pl ? 'Niedostępne zapisane oferty' : 'Unavailable saved homes'}>
          <h2 className="text-base font-bold text-slate-900">{pl ? 'Oferty już niedostępne' : 'No longer available'} · {unavailableSavedIds.length}</h2>
          <p className="mt-1 text-sm text-slate-600">{pl ? 'Te zapisane oferty zostały wstrzymane lub zakończone. Możesz je usunąć z listy.' : 'These saved homes have been paused or closed. You can remove them from your list.'}</p>
          <div className="mt-3 flex flex-wrap gap-2">
            {unavailableSavedIds.map((id, index) => <button key={id} type="button" onClick={() => onRemoveSaved(id)} className="min-h-11 rounded-xl border border-slate-200 px-4 text-sm font-semibold text-slate-700 hover:bg-slate-50">
              {pl ? `Usuń niedostępną ofertę ${index + 1}` : `Remove unavailable home ${index + 1}`}
            </button>)}
          </div>
        </section>}

      </div>
      <ConfirmDialog
        open={confirmClear}
        onClose={() => { setConfirmClear(false); setClearError(null); }}
        onConfirm={clearSaved}
        loading={clearing}
        error={clearError}
        title={pl ? 'Usunąć wszystkie zapisane oferty?' : 'Clear all saved homes?'}
        description={pl ? 'Usunie to wszystkie oferty z Twojej listy zapisanych.' : 'This removes every home from your saved list.'}
        confirmLabel={pl ? 'Usuń wszystkie' : 'Clear all'}
        cancelLabel={pl ? 'Anuluj' : 'Cancel'}
        closeLabel={pl ? 'Zamknij okno' : 'Close dialog'}
      />
    </div>
  );
};
