import PopularGames from "./Gamehub-Components-01/Popular-Games-01/Popular-Games";
import NewlyAddedGames from "./Gamehub-Components-01/Newly-Added-Games-01/Newly-Added-Games";
import RecentlyUpdatedGames from "./Gamehub-Components-01/Recently-Updated-Games-01/Recently-Updated-Games";
import FilterBar from "../../components/FilterBar/FilterBar";
import { GamehubProvider, useGamehub } from "./GamehubContext";

function GamehubContent() {
    const { filters, setFilters, availableGenres, repackSizeRange, originalSizeRange } = useGamehub();
    return (
        <main class="relative flex min-h-full w-full flex-col gap-6 overflow-y-auto bg-background pb-4 no-scrollbar">
            <header class="mx-auto w-full max-w-screen-2xl px-5 pt-6 sm:px-6">
                <p class="text-[11px] font-semibold uppercase tracking-[0.18em] text-accent">Your game hub</p>
                <div class="mt-1 flex flex-wrap items-end justify-between gap-x-6 gap-y-2">
                    <div>
                        <h1 class="font-titles text-2xl font-semibold tracking-tight text-text sm:text-3xl">Game hub</h1>
                        <p class="mt-1 max-w-2xl text-sm leading-relaxed text-muted">A clean place to discover featured games, new additions, and updates.</p>
                    </div>
                </div>
            </header>
            <PopularGames />
            <div class="sticky top-0 z-30 border-y border-secondary-20/30 bg-background/95 px-4 py-3 backdrop-blur-sm">
                <div class="mx-auto w-full max-w-screen-2xl">
                    <div class="mb-2 flex items-center justify-between px-1">
                        <h2 class="font-titles text-sm font-semibold text-text">Browse catalog</h2>
                        <span class="text-xs text-muted">Refine your picks</span>
                    </div>
                    <FilterBar
                        availableGenres={availableGenres()}
                        repackSizeRange={repackSizeRange()}
                        originalSizeRange={originalSizeRange()}
                        filters={filters()}
                        onFilterChange={setFilters}
                    />
                </div>
            </div>
            <NewlyAddedGames />
            <RecentlyUpdatedGames />
        </main>
    );
}

export default function Gamehub() {
    return (
        <GamehubProvider>
            <GamehubContent />
        </GamehubProvider>
    );
}
