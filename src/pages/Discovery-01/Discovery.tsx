import { createSignal, For, Suspense, createResource, lazy, createMemo, Show, onMount, onCleanup } from 'solid-js';
import type { Game } from '../../bindings';
import LoadingPage from '../LoadingPage-01/LoadingPage';
import { GamesCacheApi } from '../../api/cache/api';
import { LibraryApi } from '../../api/library/api';
import FilterBar from '../../components/FilterBar/FilterBar';
import { FilterState, DEFAULT_FILTER_STATE, SizeRange } from '../../types/filters';
import { getAllGenres, getSizeRange, filterGames, hasActiveFilters } from '../../helpers/gameFilters';
import { listen, type UnlistenFn } from '@tauri-apps/api/event';

const LazyDiscoveryRow = lazy(() => import("./Discovery-Components/DiscoveryRow"));

const gameCacheInst = new GamesCacheApi();
const libraryInst = new LibraryApi();
const [filters, setFilters] = createSignal<FilterState>(DEFAULT_FILTER_STATE);

const ITEMS_PER_PAGE = 10;
const DEFAULT_SIZE_RANGE: SizeRange = { min: 0, max: 600 * 1024 * 1024 * 1024 };

// Fetcher for createResource
async function fetchDiscoveryData() {
  const [gamesResult, savedGamesResult] = await Promise.allSettled([
    gameCacheInst.getDiscoveryGames(),
    libraryInst.getGamesToDownload(),
  ]);

  if (gamesResult.status === "rejected") {
    console.error("Discovery catalog request failed:", gamesResult.reason);
    return { games: [] as Game[], toDownloadLater: new Set<string>(), error: "The catalog could not be loaded." };
  }
  if (gamesResult.value.status !== "ok") {
    return { games: [] as Game[], toDownloadLater: new Set<string>(), error: "The catalog could not be loaded." };
  }

  const games = await gameCacheInst.removeNSFW(gamesResult.value.data);
  const toDownloadLater = savedGamesResult.status === "fulfilled"
    ? new Set(savedGamesResult.value.map((game) => game.title))
    : new Set<string>();

  return {
    games,
    toDownloadLater,
    error: savedGamesResult.status === "rejected"
      ? "Games loaded, but saved-game status could not be checked."
      : null,
  };
}

export default function DiscoveryPage() {
  const [data, { refetch }] = createResource(fetchDiscoveryData);
  const [currentPage, setCurrentPage] = createSignal(1);
  const [scrollBehavior, setScrollBehavior] = createSignal<ScrollBehavior>('auto');

  onMount(() => {
    let unlisten: UnlistenFn | undefined;
    listen('discovery-ready', () => {
      gameCacheInst.clearCache('discovery');
      refetch();
    }).then(fn => { unlisten = fn; });

    // OS animation preference for scroll
    const mediaQuery = window.matchMedia('(prefers-reduced-motion: reduce)');
    const mapMotionToBehavior = (matches: boolean) => matches ? 'auto' : 'smooth';
    setScrollBehavior(mapMotionToBehavior(mediaQuery.matches));
    const mediaQueryScrollListener = (e: MediaQueryListEvent) => setScrollBehavior(mapMotionToBehavior(e.matches));
    mediaQuery.addEventListener('change', mediaQueryScrollListener);

    onCleanup(() => { unlisten?.(); mediaQuery.removeEventListener('change', mediaQueryScrollListener); });
  });

  // Derived state
  const games = () => data()?.games ?? [];
  const toDownloadLater = () => data()?.toDownloadLater ?? new Set<string>();

  const availableGenres = createMemo(() => getAllGenres(games()));
  const repackSizeRange = createMemo(() => games().length ? getSizeRange(games(), 'repack') : DEFAULT_SIZE_RANGE);
  const originalSizeRange = createMemo(() => games().length ? getSizeRange(games(), 'original') : DEFAULT_SIZE_RANGE);
  const scrollElement = () => document.getElementById('scrollElement');
  const filteredGames = createMemo(() => filterGames(games(), filters()));
  const totalPages = createMemo(() => Math.ceil(filteredGames().length / ITEMS_PER_PAGE));
  const paginatedGames = createMemo(() => {
    const start = (currentPage() - 1) * ITEMS_PER_PAGE;
    return filteredGames().slice(start, start + ITEMS_PER_PAGE);
  });

  const handleFilterChange = (newFilters: FilterState) => {
    setFilters(newFilters);
    setCurrentPage(1);
    scrollElement()?.scrollTo({ top: 0, behavior: "instant" });
  };

  const handlePageChange = (page: number) => {
    setCurrentPage(page);
    scrollElement()?.scrollTo({ top: 0, behavior: scrollBehavior() });
  };

  return (
    <Suspense fallback={<LoadingPage />}>
      <main class="min-h-full bg-background">
      <header class="mx-auto w-full max-w-screen-2xl px-5 pb-3 pt-6 sm:px-6">
        <p class="text-[11px] font-semibold uppercase tracking-[0.18em] text-accent">Full catalog</p>
        <h1 class="mt-1 font-titles text-2xl font-semibold tracking-tight text-text sm:text-3xl">Browse games</h1>
        <p class="mt-1 max-w-2xl text-sm leading-relaxed text-muted">Narrow the catalog by genre or download size, then save games for later.</p>
      </header>

      <Show when={data()?.error}>
        <div role="status" class="mx-auto mb-3 flex w-full max-w-screen-2xl items-center justify-between gap-3 px-5 text-sm text-amber-300 sm:px-6">
          <span>{data()?.error}</span>
          <button type="button" class="shrink-0 rounded-md border border-amber-300/30 px-3 py-1.5 hover:bg-amber-300/10" onClick={() => refetch()}>
            Retry
          </button>
        </div>
      </Show>

      {/* Sticky Header */}
      <div class="sticky top-0 z-30 border-y border-secondary-20/30 bg-background/95 px-4 py-3 backdrop-blur-sm">
        <div class="mx-auto w-full max-w-screen-2xl">
          <FilterBar
            availableGenres={availableGenres()}
            repackSizeRange={repackSizeRange()}
            originalSizeRange={originalSizeRange()}
            filters={filters()}
            onFilterChange={handleFilterChange}
            currentPage={currentPage()}
            totalPages={totalPages()}
            onPageChange={handlePageChange}
          />
          <div class="mt-2 flex items-center justify-between gap-3 px-1 text-xs text-muted">
            <span>Showing {paginatedGames().length} of {filteredGames().length} games</span>
            <Show when={hasActiveFilters(filters())}>
              <span class="rounded-full border border-accent/30 bg-accent/10 px-2.5 py-1 font-medium text-accent">Filters applied</span>
            </Show>
          </div>
        </div>
      </div>

      {/* Games Grid */}
      <div class="relative flex w-full grow flex-col bg-background">
        <div class="mx-auto grid w-full max-w-screen-2xl grid-cols-1 gap-4 p-4 sm:grid-cols-2 md:p-6 lg:grid-cols-3 2xl:grid-cols-4">
          <For each={paginatedGames()}>
            {(game) => (
              <LazyDiscoveryRow
                game={game}
                isFavorite={toDownloadLater().has(game.title)}
              />
            )}
          </For>

          <Show when={!data.loading && !data()?.error && paginatedGames().length === 0}>
            <div class="col-span-full flex flex-col items-center justify-center rounded-xl border border-secondary-20/30 bg-background-70 py-16 text-muted">
              <p class="text-base font-medium text-text">No games found</p>
              <p class="mt-1 text-sm">Try changing your search or filters.</p>
            </div>
          </Show>
        </div>
      </div>
      </main>
    </Suspense>
  );
}
