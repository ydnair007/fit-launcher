import { Show } from 'solid-js';
import { useGamehub } from '../../GamehubContext';
import GamehubGameGrid from '../GamehubGameGrid';

export default function RecentlyUpdatedGames() {
    const { filteredRecentlyUpdated, loading } = useGamehub();

    return (
        <section class="flex flex-col gap-4 pb-6">
            <div class="mx-auto flex w-full max-w-screen-2xl items-end justify-between gap-4 px-4">
                <div>
                    <h2 class="font-titles text-lg font-semibold text-text sm:text-xl">Recently updated</h2>
                    <p class="mt-0.5 text-sm text-muted">Latest updates for games in the catalog</p>
                </div>
                <span class="shrink-0 rounded-full border border-secondary-20/40 bg-popup-background px-2.5 py-1 text-xs tabular-nums text-muted">{filteredRecentlyUpdated().length} games</span>
            </div>
            <Show when={filteredRecentlyUpdated().length > 0} fallback={
                <Show when={!loading()}><p class="mx-auto w-full max-w-screen-2xl px-4 text-sm text-muted">No recently updated games match these filters.</p></Show>
            }>
                <GamehubGameGrid games={filteredRecentlyUpdated()} />
            </Show>
        </section>
    );
}
