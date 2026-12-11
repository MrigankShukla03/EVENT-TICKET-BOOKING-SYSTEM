import { useCallback, useEffect, useState } from 'react';
import { useLocation, useSearchParams } from 'react-router-dom';
import { EventCard } from '../components/events/EventCard';
import { Alert } from '../components/ui/Alert';
import { EmptyState } from '../components/ui/FeedbackStates';
import { EventCardSkeletonGrid } from '../components/ui/Skeletons';
import { APP_LOCALE_CONFIG } from '../config/locale';
import { extractApiErrorMessage } from '../services/apiClient';
import { eventsApi } from '../services/eventsApi';
import type { EventItem, PaginationMeta } from '../types/api';
import { EVENT_CATEGORIES, formatCurrency } from '../utils/formatters';

interface FilterState {
  name: string;
  venue: string;
  category: string;
  dateFrom: string;
  dateTo: string;
  minPrice: string;
  maxPrice: string;
  sortBy: 'dateTime' | 'ticketPrice' | 'name';
  sortOrder: 'asc' | 'desc';
}

const DEFAULT_FILTERS: FilterState = {
  name: '',
  venue: '',
  category: '',
  dateFrom: '',
  dateTo: '',
  minPrice: '',
  maxPrice: '',
  sortBy: 'dateTime',
  sortOrder: 'asc',
};

export function EventsDashboardPage() {
  const [searchParams] = useSearchParams();
  const location = useLocation();
  const accessDenied = Boolean((location.state as { accessDenied?: boolean } | null)?.accessDenied);

  const [filters, setFilters] = useState<FilterState>(() => ({
    ...DEFAULT_FILTERS,
    category: searchParams.get('category') ?? '',
  }));
  const [appliedFilters, setAppliedFilters] = useState<FilterState>(() => ({
    ...DEFAULT_FILTERS,
    category: searchParams.get('category') ?? '',
  }));
  const [validationError, setValidationError] = useState<string | null>(null);
  const [page, setPage] = useState(1);
  const [events, setEvents] = useState<EventItem[]>([]);
  const [meta, setMeta] = useState<PaginationMeta | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const hasSearchCriteria = Boolean(
    appliedFilters.name.trim() ||
      appliedFilters.venue.trim() ||
      appliedFilters.category ||
      appliedFilters.dateFrom ||
      appliedFilters.dateTo ||
      appliedFilters.minPrice ||
      appliedFilters.maxPrice,
  );

  const fetchEvents = useCallback(async () => {
    setIsLoading(true);
    setError(null);
    try {
      const result = hasSearchCriteria
        ? await eventsApi.search({
            name: appliedFilters.name.trim() || undefined,
            venue: appliedFilters.venue.trim() || undefined,
            category: appliedFilters.category || undefined,
            dateFrom: appliedFilters.dateFrom
              ? new Date(appliedFilters.dateFrom).toISOString()
              : undefined,
            dateTo: appliedFilters.dateTo
              ? new Date(`${appliedFilters.dateTo}T23:59:59`).toISOString()
              : undefined,
            minPrice: appliedFilters.minPrice || undefined,
            maxPrice: appliedFilters.maxPrice || undefined,
            page,
            limit: 9,
            sortBy: appliedFilters.sortBy,
            sortOrder: appliedFilters.sortOrder,
          })
        : await eventsApi.list({
            page,
            limit: 9,
            sortBy: appliedFilters.sortBy,
            sortOrder: appliedFilters.sortOrder,
          });

      setEvents(result.events);
      setMeta(result.meta);
    } catch (err) {
      setError(extractApiErrorMessage(err, 'Failed to load upcoming events.'));
    } finally {
      setIsLoading(false);
    }
  }, [appliedFilters, hasSearchCriteria, page]);

  useEffect(() => {
    void fetchEvents();
  }, [fetchEvents]);

  const validateFilters = (candidate: FilterState): string | null => {
    if (candidate.minPrice && Number(candidate.minPrice) < 0) {
      return 'Minimum price cannot be negative.';
    }
    if (candidate.maxPrice && Number(candidate.maxPrice) < 0) {
      return 'Maximum price cannot be negative.';
    }
    if (
      candidate.minPrice &&
      candidate.maxPrice &&
      Number(candidate.minPrice) > Number(candidate.maxPrice)
    ) {
      return 'Minimum price cannot be greater than maximum price.';
    }
    if (candidate.dateFrom && candidate.dateTo && candidate.dateFrom > candidate.dateTo) {
      return 'From date cannot be later than To date.';
    }
    return null;
  };

  const handleApplyFilters = (e: React.FormEvent) => {
    e.preventDefault();
    const issue = validateFilters(filters);
    if (issue) {
      setValidationError(issue);
      return;
    }
    setValidationError(null);
    setPage(1);
    setAppliedFilters({ ...filters });
  };

  const handleCategorySelect = (category: string) => {
    setValidationError(null);
    const next = { ...filters, category };
    setFilters(next);
    setPage(1);
    setAppliedFilters(next);
  };

  const handleClearSingleFilter = (key: keyof FilterState) => {
    setValidationError(null);
    const nextFilters = { ...filters, [key]: '' };
    const nextApplied = { ...appliedFilters, [key]: '' };
    setFilters(nextFilters);
    setAppliedFilters(nextApplied);
    setPage(1);
  };

  const handleResetFilters = () => {
    setValidationError(null);
    setFilters(DEFAULT_FILTERS);
    setAppliedFilters(DEFAULT_FILTERS);
    setPage(1);
  };

  const activeFilterChips: Array<{ key: keyof FilterState; label: string }> = [];
  if (appliedFilters.name.trim()) {
    activeFilterChips.push({ key: 'name', label: `Name: ${appliedFilters.name.trim()}` });
  }
  if (appliedFilters.venue.trim()) {
    activeFilterChips.push({ key: 'venue', label: `Venue: ${appliedFilters.venue.trim()}` });
  }
  if (appliedFilters.category) {
    activeFilterChips.push({ key: 'category', label: `Category: ${appliedFilters.category}` });
  }
  if (appliedFilters.dateFrom) {
    activeFilterChips.push({ key: 'dateFrom', label: `From: ${appliedFilters.dateFrom}` });
  }
  if (appliedFilters.dateTo) {
    activeFilterChips.push({ key: 'dateTo', label: `To: ${appliedFilters.dateTo}` });
  }
  if (appliedFilters.minPrice) {
    activeFilterChips.push({
      key: 'minPrice',
      label: `Min: ${formatCurrency(appliedFilters.minPrice)}`,
    });
  }
  if (appliedFilters.maxPrice) {
    activeFilterChips.push({
      key: 'maxPrice',
      label: `Max: ${formatCurrency(appliedFilters.maxPrice)}`,
    });
  }

  return (
    <div className="max-w-7xl mx-auto px-gutter-md sm:px-gutter-lg lg:px-gutter-xl py-gutter-xl flex flex-col gap-gutter-lg">
      {accessDenied && (
        <Alert variant="warning" title="Admin access required">
          That page is restricted to StagePass administrators.
        </Alert>
      )}

      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-gutter-md">
        <div>
          <h1 className="font-headline text-headline-lg text-light-on-surface">Upcoming Events</h1>
          <p className="font-body text-body-md text-light-on-surface-variant">
            Browse live events with real-time seat inventory and instant ticket confirmation.
          </p>
        </div>

        <div className="flex items-center gap-2">
          <label
            htmlFor="sort-events"
            className="font-label text-label-md text-light-on-surface-variant"
          >
            Sort by:
          </label>
          <select
            id="sort-events"
            value={`${filters.sortBy}:${filters.sortOrder}`}
            onChange={(e) => {
              const [sortBy, sortOrder] = e.target.value.split(':') as [
                FilterState['sortBy'],
                FilterState['sortOrder'],
              ];
              const next = { ...filters, sortBy, sortOrder };
              setFilters(next);
              setAppliedFilters(next);
              setPage(1);
            }}
            className="rounded border-light-outline-variant bg-light-surface-container-lowest font-label text-label-md text-light-on-surface focus:border-accent focus:ring-accent"
          >
            <option value="dateTime:asc">Soonest First</option>
            <option value="dateTime:desc">Latest Date</option>
            <option value="ticketPrice:asc">Price: Low to High</option>
            <option value="ticketPrice:desc">Price: High to Low</option>
            <option value="name:asc">Name: A to Z</option>
          </select>
        </div>
      </div>

      {/* Category Pills */}
      <div className="flex flex-wrap items-center gap-2" role="group" aria-label="Category filter">
        <button
          type="button"
          onClick={() => handleCategorySelect('')}
          className={`px-3.5 py-1.5 rounded-full font-label text-label-md transition-colors ${
            filters.category === ''
              ? 'bg-light-primary text-light-on-primary'
              : 'bg-light-surface-container-lowest border border-light-outline-variant text-light-on-surface-variant hover:border-light-primary'
          }`}
        >
          All Categories
        </button>
        {EVENT_CATEGORIES.map((category) => (
          <button
            key={category}
            type="button"
            onClick={() => handleCategorySelect(category)}
            className={`px-3.5 py-1.5 rounded-full font-label text-label-md transition-colors ${
              filters.category.toLowerCase() === category.toLowerCase()
                ? 'bg-light-primary text-light-on-primary'
                : 'bg-light-surface-container-lowest border border-light-outline-variant text-light-on-surface-variant hover:border-light-primary'
            }`}
          >
            {category}
          </button>
        ))}
      </div>

      {/* Search & Multi-Criteria Filter Panel */}
      <form
        onSubmit={handleApplyFilters}
        className="bg-light-surface-container-lowest border border-light-outline-variant rounded-md p-gutter-lg shadow-card flex flex-col gap-gutter-md"
        noValidate
      >
        <div className="flex items-center justify-between">
          <h2 className="font-title text-title-md text-light-on-surface flex items-center gap-2">
            <span
              className="material-symbols-outlined text-light-secondary text-[20px]"
              aria-hidden="true"
            >
              tune
            </span>
            Search &amp; Filters
          </h2>
          {hasSearchCriteria && (
            <button
              type="button"
              onClick={handleResetFilters}
              className="font-label text-label-md text-accent hover:underline"
            >
              Reset Filters
            </button>
          )}
        </div>

        {validationError && <Alert variant="error">{validationError}</Alert>}

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-6 gap-gutter-md">
          <div className="lg:col-span-2">
            <label
              htmlFor="filter-name"
              className="block font-label text-label-sm text-light-on-surface-variant mb-1"
            >
              Event Name
            </label>
            <input
              id="filter-name"
              type="text"
              placeholder="Search event title..."
              value={filters.name}
              onChange={(e) => setFilters((f) => ({ ...f, name: e.target.value }))}
              className="w-full rounded border-light-outline-variant font-body text-body-md focus:border-accent focus:ring-accent"
            />
          </div>

          <div className="lg:col-span-2">
            <label
              htmlFor="filter-venue"
              className="block font-label text-label-sm text-light-on-surface-variant mb-1"
            >
              Venue
            </label>
            <input
              id="filter-venue"
              type="text"
              placeholder="Search venue or city..."
              value={filters.venue}
              onChange={(e) => setFilters((f) => ({ ...f, venue: e.target.value }))}
              className="w-full rounded border-light-outline-variant font-body text-body-md focus:border-accent focus:ring-accent"
            />
          </div>

          <div>
            <label
              htmlFor="filter-min-price"
              className="block font-label text-label-sm text-light-on-surface-variant mb-1"
            >
              Min Price ({APP_LOCALE_CONFIG.currencySymbol})
            </label>
            <input
              id="filter-min-price"
              type="number"
              min="0"
              step="0.01"
              placeholder="0"
              value={filters.minPrice}
              onChange={(e) => setFilters((f) => ({ ...f, minPrice: e.target.value }))}
              className="w-full rounded border-light-outline-variant font-body text-body-md focus:border-accent focus:ring-accent"
            />
          </div>

          <div>
            <label
              htmlFor="filter-max-price"
              className="block font-label text-label-sm text-light-on-surface-variant mb-1"
            >
              Max Price ({APP_LOCALE_CONFIG.currencySymbol})
            </label>
            <input
              id="filter-max-price"
              type="number"
              min="0"
              step="0.01"
              placeholder="5000"
              value={filters.maxPrice}
              onChange={(e) => setFilters((f) => ({ ...f, maxPrice: e.target.value }))}
              className="w-full rounded border-light-outline-variant font-body text-body-md focus:border-accent focus:ring-accent"
            />
          </div>

          <div className="lg:col-span-2">
            <label
              htmlFor="filter-date-from"
              className="block font-label text-label-sm text-light-on-surface-variant mb-1"
            >
              From Date
            </label>
            <input
              id="filter-date-from"
              type="date"
              value={filters.dateFrom}
              onChange={(e) => setFilters((f) => ({ ...f, dateFrom: e.target.value }))}
              className="w-full rounded border-light-outline-variant font-body text-body-md focus:border-accent focus:ring-accent"
            />
          </div>

          <div className="lg:col-span-2">
            <label
              htmlFor="filter-date-to"
              className="block font-label text-label-sm text-light-on-surface-variant mb-1"
            >
              To Date
            </label>
            <input
              id="filter-date-to"
              type="date"
              value={filters.dateTo}
              onChange={(e) => setFilters((f) => ({ ...f, dateTo: e.target.value }))}
              className="w-full rounded border-light-outline-variant font-body text-body-md focus:border-accent focus:ring-accent"
            />
          </div>

          <div className="lg:col-span-2 flex items-end gap-2">
            <button
              type="submit"
              className="flex-1 inline-flex items-center justify-center gap-1.5 px-4 py-2.5 rounded bg-light-primary text-light-on-primary font-label text-label-lg hover:bg-light-primary-container transition-colors"
            >
              <span className="material-symbols-outlined text-[18px]" aria-hidden="true">
                search
              </span>
              Apply Filters
            </button>
          </div>
        </div>

        {/* Active Individual Filter Chips */}
        {activeFilterChips.length > 0 && (
          <div className="flex flex-wrap items-center gap-2 pt-2 border-t border-light-outline-variant/60">
            <span className="font-label text-label-sm text-light-on-surface-variant">
              Active filters:
            </span>
            {activeFilterChips.map((chip) => (
              <span
                key={chip.key}
                className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-light-secondary-container text-light-on-secondary-container font-label text-label-sm"
              >
                <span>{chip.label}</span>
                <button
                  type="button"
                  aria-label={`Remove filter ${chip.label}`}
                  onClick={() => handleClearSingleFilter(chip.key)}
                  className="hover:text-light-primary rounded-full"
                >
                  <span className="material-symbols-outlined text-[14px]" aria-hidden="true">
                    close
                  </span>
                </button>
              </span>
            ))}
          </div>
        )}
      </form>

      {/* Search Result Count */}
      {!isLoading && !error && meta && (
        <div className="flex items-center justify-between font-body text-body-md text-light-on-surface-variant">
          <p data-testid="events-result-count" className="tabular-nums">
            {hasSearchCriteria
              ? `Found ${meta.total} matching event${meta.total === 1 ? '' : 's'}`
              : `Showing ${meta.total} upcoming event${meta.total === 1 ? '' : 's'}`}
          </p>
          {meta.totalPages > 1 && (
            <p className="font-body text-body-sm tabular-nums">
              Page {meta.page} of {meta.totalPages}
            </p>
          )}
        </div>
      )}

      {error && <Alert variant="error">{error}</Alert>}

      {isLoading ? (
        <EventCardSkeletonGrid count={6} />
      ) : events.length === 0 ? (
        <EmptyState
          icon="event_busy"
          title="No matching events found"
          description={
            hasSearchCriteria
              ? 'Try adjusting or clearing your search filters to see more upcoming events.'
              : 'There are currently no upcoming events scheduled. Check back soon!'
          }
          action={
            hasSearchCriteria ? (
              <button
                type="button"
                onClick={handleResetFilters}
                className="px-4 py-2 rounded bg-light-primary text-light-on-primary font-label text-label-md"
              >
                Clear All Filters
              </button>
            ) : undefined
          }
        />
      ) : (
        <>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-gutter-lg">
            {events.map((event) => (
              <EventCard key={event.id} event={event} />
            ))}
          </div>

          {meta && meta.totalPages > 1 && (
            <div className="flex items-center justify-between pt-gutter-md border-t border-light-outline-variant">
              <p className="font-body text-body-sm text-light-on-surface-variant tabular-nums">
                Showing page {meta.page} of {meta.totalPages} ({meta.total} events)
              </p>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  disabled={meta.page <= 1}
                  onClick={() => setPage((p) => Math.max(1, p - 1))}
                  className="px-3.5 py-1.5 rounded border border-light-outline-variant font-label text-label-md disabled:opacity-40 hover:bg-light-surface-container-low"
                >
                  Previous
                </button>
                <button
                  type="button"
                  disabled={meta.page >= meta.totalPages}
                  onClick={() => setPage((p) => p + 1)}
                  className="px-3.5 py-1.5 rounded border border-light-outline-variant font-label text-label-md disabled:opacity-40 hover:bg-light-surface-container-low"
                >
                  Next
                </button>
              </div>
            </div>
          )}
        </>
      )}
    </div>
  );
}
