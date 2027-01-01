import React, { useState } from 'react';
import { Check, SlidersHorizontal, X } from 'lucide-react';
import { SupportedLocale } from '../utils/formatters';
import { t } from '../utils/translations';
import { Button, Checkbox, Dialog } from './ui';

type SortOption = 'soonest' | 'price-asc' | 'newest';

export interface FilterValues {
  maxRent: number;
  moveInDate: string;
  roomType: string;
  isFurnishedOnly: boolean;
  billsIncludedOnly: boolean;
  meldunekOnly: boolean;
  maxFlatmates: number | null;
  sortBy: SortOption;
}

interface FiltersBarProps {
  filters: FilterValues;
  onFilterChange: (newFilters: Partial<FilterValues>) => void;
  onResetFilters: () => void;
  resultsCount: number;
  locale?: SupportedLocale;
}

export const FiltersBar: React.FC<FiltersBarProps> = ({
  filters,
  onFilterChange,
  onResetFilters,
  resultsCount,
  locale = 'en',
}) => {
  const strings = t[locale === 'pl' ? 'pl' : 'en'];
  const [mobileFiltersOpen, setMobileFiltersOpen] = useState(false);

  const activeChips: { key: string; label: string; onRemove: () => void }[] = [];

  if (filters.maxRent < 5000) {
    activeChips.push({
      key: 'price',
      label: `≤ PLN ${filters.maxRent}`,
      onRemove: () => onFilterChange({ maxRent: 5000 }),
    });
  }

  if (filters.moveInDate) {
    activeChips.push({
      key: 'date',
      label: `${strings.searchMoveInDate}: ${filters.moveInDate}`,
      onRemove: () => onFilterChange({ moveInDate: '' }),
    });
  }

  if (filters.roomType && filters.roomType !== 'All room types' && filters.roomType !== 'All Types') {
    activeChips.push({
      key: 'roomType',
      label: filters.roomType,
      onRemove: () => onFilterChange({ roomType: 'All room types' }),
    });
  }

  if (filters.isFurnishedOnly) {
    activeChips.push({
      key: 'furnished',
      label: strings.filterFurnished,
      onRemove: () => onFilterChange({ isFurnishedOnly: false }),
    });
  }

  if (filters.billsIncludedOnly) {
    activeChips.push({
      key: 'bills',
      label: strings.filterBillsIncluded,
      onRemove: () => onFilterChange({ billsIncludedOnly: false }),
    });
  }

  if (filters.meldunekOnly) {
    activeChips.push({
      key: 'meldunek',
      label: strings.filterMeldunek,
      onRemove: () => onFilterChange({ meldunekOnly: false }),
    });
  }

  const resultsLabel =
    resultsCount === 1 ? `1 ${strings.roomCountSingular}` : `${resultsCount} ${strings.roomsCount}`;

  const pillClass = (active: boolean) =>
    `shrink-0 min-h-10 px-4 py-2 rounded-full text-xs font-medium border transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--color-primary)] ${
      active
        ? 'bg-[var(--color-brand-navy)] text-white border-[var(--color-brand-navy)] shadow-xs'
        : 'bg-white text-slate-800 border-slate-200/90 hover:border-slate-400'
    }`;

  return (
    <div className="r8-motion-filters w-full space-y-3">
      <div className="flex items-center gap-2 overflow-x-auto pb-1 pt-1 scrollbar-none no-scrollbar">
        <button
          type="button"
          aria-pressed={filters.isFurnishedOnly}
          onClick={() => onFilterChange({ isFurnishedOnly: !filters.isFurnishedOnly })}
          className={pillClass(filters.isFurnishedOnly)}
        >
          {locale === 'pl' ? 'Umeblowane' : 'Furnished'}
        </button>

        <button
          type="button"
          aria-pressed={filters.billsIncludedOnly}
          onClick={() => onFilterChange({ billsIncludedOnly: !filters.billsIncludedOnly })}
          className={pillClass(filters.billsIncludedOnly)}
        >
          {locale === 'pl' ? 'Rachunki w cenie' : 'Bills included'}
        </button>

        <button
          type="button"
          aria-pressed={filters.meldunekOnly}
          onClick={() => onFilterChange({ meldunekOnly: !filters.meldunekOnly })}
          className={pillClass(filters.meldunekOnly)}
        >
          {locale === 'pl' ? 'Meldunek wg autora' : 'Meldunek reported'}
        </button>

        <button
          type="button"
          aria-pressed={filters.maxFlatmates === 0}
          onClick={() => onFilterChange({ maxFlatmates: filters.maxFlatmates === 0 ? null : 0 })}
          className={pillClass(filters.maxFlatmates === 0)}
        >
          {locale === 'pl' ? 'Bez współlokatorów' : 'No flatmates'}
        </button>

        <button
          type="button"
          onClick={() => setMobileFiltersOpen(true)}
          aria-haspopup="dialog"
          aria-label={locale === 'pl' ? 'Więcej filtrów' : 'More filters'}
          className="shrink-0 min-w-10 min-h-10 p-2.5 rounded-full border border-slate-200/90 text-slate-700 bg-white hover:bg-slate-50 transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--color-primary)]"
        >
          <SlidersHorizontal className="w-4 h-4" aria-hidden="true" />
        </button>
      </div>

      <div className="flex items-center justify-between pt-1">
        <span className="text-sm font-semibold text-slate-800 tnum">{resultsLabel}</span>

        <div className="flex items-center gap-1.5 text-xs text-slate-700 font-medium">
          <span className="text-slate-600 hidden xs:inline">{locale === 'pl' ? 'Sortuj:' : 'Sort:'}</span>
          <select
            aria-label={strings.filterSortLabel}
            value={filters.sortBy}
            onChange={(e) => onFilterChange({ sortBy: e.target.value as SortOption })}
            className="min-h-9 text-xs font-semibold bg-transparent text-slate-900 border-none focus:outline-none focus-visible:ring-2 focus-visible:ring-[var(--color-primary)] rounded-md cursor-pointer pr-1"
          >
            <option value="soonest">{strings.sortSoonestMoveIn}</option>
            <option value="price-asc">{strings.sortPriceLowToHigh}</option>
            <option value="newest">{strings.sortNewest}</option>
          </select>
        </div>
      </div>

      {activeChips.length > 0 && (
        <div className="flex items-center gap-1.5 flex-wrap pt-0.5">
          {activeChips.map((chip) => (
            <span
              key={chip.key}
              className="inline-flex items-center gap-1 pl-2.5 pr-1 py-1 rounded-full text-xs font-medium bg-slate-100 text-slate-800 border border-slate-200"
            >
              <span>{chip.label}</span>
              <button
                type="button"
                onClick={chip.onRemove}
                aria-label={`Remove filter ${chip.label}`}
                className="inline-flex h-6 w-6 items-center justify-center hover:bg-slate-200 rounded-full text-slate-700 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--color-primary)]"
              >
                <X className="w-3 h-3" aria-hidden="true" />
              </button>
            </span>
          ))}
          <button
            type="button"
            onClick={onResetFilters}
            className="min-h-9 px-2 text-xs text-[var(--color-primary-text)] hover:underline font-semibold ml-1 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--color-primary)] rounded-md"
          >
            {strings.filterReset}
          </button>
        </div>
      )}

      <Dialog
        open={mobileFiltersOpen}
        onClose={() => setMobileFiltersOpen(false)}
        title={locale === 'pl' ? 'Filtry pokoi' : 'Room filters'}
        closeLabel={locale === 'pl' ? 'Zamknij filtry' : 'Close filters'}
        size="fullscreen"
        footer={
          <div className="flex w-full gap-2">
            <Button variant="secondary" className="flex-1" onClick={onResetFilters}>
              {strings.filterReset}
            </Button>
            <Button variant="primary" className="flex-[2]" onClick={() => setMobileFiltersOpen(false)}>
              {locale === 'pl' ? `Pokaż (${resultsLabel})` : `Show (${resultsLabel})`}
            </Button>
          </div>
        }
      >
        <div className="space-y-6">
          <div>
            <div className="flex items-center justify-between text-xs font-bold text-slate-800 mb-2">
              <label htmlFor="mobile-filter-max-rent">{strings.filterPrice}</label>
              <span className="text-[var(--color-primary-text)] font-bold tnum">≤ PLN {filters.maxRent}</span>
            </div>
            <input
              id="mobile-filter-max-rent"
              type="range"
              min={1000}
              max={5000}
              step={100}
              value={filters.maxRent}
              onChange={(e) => onFilterChange({ maxRent: Number(e.target.value) })}
              className="w-full accent-[var(--color-primary)]"
            />
          </div>

          <div className="space-y-2.5">
            <Checkbox
              id="filter-furnished"
              checked={filters.isFurnishedOnly}
              onChange={(e) => onFilterChange({ isFurnishedOnly: e.target.checked })}
              label={strings.filterFurnished}
            />
            <Checkbox
              id="filter-bills"
              checked={filters.billsIncludedOnly}
              onChange={(e) => onFilterChange({ billsIncludedOnly: e.target.checked })}
              label={strings.filterBillsIncluded}
            />
            <Checkbox
              id="filter-meldunek"
              checked={filters.meldunekOnly}
              onChange={(e) => onFilterChange({ meldunekOnly: e.target.checked })}
              label={strings.filterMeldunek}
            />
          </div>

          <fieldset className="space-y-2">
            <legend className="text-xs font-bold text-slate-800 uppercase tracking-wider mb-2">
              {strings.filterSortLabel}
            </legend>
            {[
              { val: 'soonest', label: strings.sortSoonestMoveIn },
              { val: 'price-asc', label: strings.sortPriceLowToHigh },
              { val: 'newest', label: strings.sortNewest },
            ].map((s) => (
              <button
                key={s.val}
                type="button"
                aria-pressed={filters.sortBy === s.val}
                onClick={() => onFilterChange({ sortBy: s.val as SortOption })}
                className={`w-full min-h-11 px-3 py-2.5 rounded-xl border text-xs font-medium text-left flex items-center justify-between cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--color-primary)] ${
                  filters.sortBy === s.val
                    ? 'border-[var(--color-primary)] bg-[var(--color-secondary)] text-[var(--color-primary-text)]'
                    : 'border-slate-200 text-slate-700'
                }`}
              >
                <span>{s.label}</span>
                {filters.sortBy === s.val && <Check className="w-4 h-4 text-[var(--color-primary)]" aria-hidden="true" />}
              </button>
            ))}
          </fieldset>
        </div>
      </Dialog>
    </div>
  );
};
