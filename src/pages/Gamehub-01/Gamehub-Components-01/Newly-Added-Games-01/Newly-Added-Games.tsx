import { Show } from 'solid-js';
import { useGamehub } from '../../GamehubContext';
import GamehubGameGrid from '../GamehubGameGrid';

export default function NewlyAddedGames() {
  const { filteredNewlyAdded, loading } = useGamehub();

  return (
    <section class="flex flex-col gap-4 pb-3">
      <div class="mx-auto flex w-full max-w-screen-2xl items-end justify-between gap-4 px-4">
        <div>
          <h2 class="font-titles text-lg font-semibold text-text sm:text-xl">Newly added</h2>
          <p class="mt-0.5 text-sm text-muted">Fresh additions to the catalog</p>
        </div>
        <span class="shrink-0 rounded-full border border-secondary-20/40 bg-popup-background px-2.5 py-1 text-xs tabular-nums text-muted">{filteredNewlyAdded().length} games</span>
      </div>
      <Show when={filteredNewlyAdded().length > 0} fallback={
        <Show when={!loading()}><p class="mx-auto w-full max-w-screen-2xl px-4 text-sm text-muted">No new games match these filters.</p></Show>
      }>
        <GamehubGameGrid games={filteredNewlyAdded()} />
      </Show>
    </section>
  );
}
