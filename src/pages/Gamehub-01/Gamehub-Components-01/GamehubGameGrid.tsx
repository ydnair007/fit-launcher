import { For, Show } from 'solid-js';
import { useNavigate } from '@solidjs/router';
import { HardDrive } from 'lucide-solid';
import type { Game } from '../../../bindings';
import { commands } from '../../../bindings';
import LazyImage from '../../../components/LazyImage/LazyImage';
import { formatBytesToSize, parseGameSize } from '../../../helpers/gameFilters';

export default function GamehubGameGrid(props: { games: Game[] }) {
  const navigate = useNavigate();

  const openGame = async (game: Game) => {
    const uuid = await commands.hashUrl(game.href);
    navigate(`/game/${uuid}`, { state: { gameHref: game.href, gameTitle: game.title } });
  };

  return (
    <div class="mx-auto grid w-full max-w-screen-2xl grid-cols-2 gap-3 px-4 sm:grid-cols-3 lg:grid-cols-4 2xl:grid-cols-6">
      <For each={props.games}>
        {(game) => {
          const size = parseGameSize(game.details || '', 'repack');
          const genres = game.details?.match(/Genres\/Tags:\s*([^\n]+)/i)?.[1]
            ?.split(',').map(tag => tag.trim()).filter(Boolean).slice(0, 2) ?? [];
          return (
            <button
              type="button"
              class="group min-w-0 overflow-hidden rounded-xl border border-secondary-20/45 bg-popup-background text-left shadow-sm transition duration-200 hover:-translate-y-0.5 hover:border-accent/55 hover:shadow-lg hover:shadow-black/15 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent"
              onClick={() => void openGame(game)}
              title={game.title}
            >
              <div class="relative aspect-[3/4] overflow-hidden bg-secondary-20/30">
                <LazyImage
                  src={game.img}
                  alt={game.title}
                  class="h-full w-full transition-transform duration-300 group-hover:scale-[1.035]"
                  objectFit="cover"
                />
                <Show when={size > 0}>
                  <span class="absolute right-2 top-2 rounded-md border border-white/10 bg-black/75 px-2 py-1 text-[11px] font-semibold text-white shadow-sm">
                    {formatBytesToSize(size)}
                  </span>
                </Show>
              </div>
              <div class="p-3.5">
                <p class="line-clamp-2 min-h-10 text-sm font-semibold leading-snug text-text">{game.title}</p>
                <div class="mt-2 flex min-h-5 flex-wrap items-center gap-1.5">
                  <For each={genres}>
                    {(genre) => <span class="max-w-full truncate rounded-full border border-secondary-20/50 px-2 py-0.5 text-[10px] text-muted">{genre}</span>}
                  </For>
                  <Show when={size > 0 && genres.length === 0}>
                    <span class="inline-flex items-center gap-1 text-[11px] text-muted"><HardDrive size={12} />{formatBytesToSize(size)}</span>
                  </Show>
                </div>
              </div>
            </button>
          );
        }}
      </For>
    </div>
  );
}
