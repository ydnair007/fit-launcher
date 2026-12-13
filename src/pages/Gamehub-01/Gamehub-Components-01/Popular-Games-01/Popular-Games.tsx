import { createEffect, createMemo, createSignal, Show, type JSX } from 'solid-js';
import { useNavigate } from '@solidjs/router';
import { ArrowRight, Building2, ChevronLeft, ChevronRight, HardDrive, Languages, Star } from 'lucide-solid';
import { commands } from '../../../../bindings';
import LazyImage from '../../../../components/LazyImage/LazyImage';
import { extractCompany, extractLanguage, formatBytesToSize, parseGameSize } from '../../../../helpers/gameFilters';
import { useGamehub } from '../../GamehubContext';

export default function PopularGames() {
  const { popular, loading } = useGamehub();
  const [selected, setSelected] = createSignal(0);
  const navigate = useNavigate();

  createEffect(() => {
    const count = popular().length;
    setSelected(index => count === 0 ? 0 : Math.min(index, count - 1));
  });

  const current = createMemo(() => popular()[Math.min(selected(), Math.max(popular().length - 1, 0))]);
  const details = createMemo(() => {
    const description = current()?.details ?? '';
    const tags = description.match(/Genres\/Tags:\s*([^\n]+)/i)?.[1]?.trim() ?? '';
    const repackSize = parseGameSize(description, 'repack');
    return {
      tags,
      companies: extractCompany(description),
      language: extractLanguage(description),
      repackSize: repackSize > 0 ? formatBytesToSize(repackSize) : '',
    };
  });

  const displayTitle = createMemo(() => current()?.title
    ?.replace(/(?: - |, | )(Digital Deluxe|Ultimate Edition|Deluxe Edition)\s*[:\-]?.*|(?: - |, ).*/, '')
    .replace(/\s*[:\-]\s*$/, '')
    .replace(/\(.*?\)/g, '')
    .replace(/[\–].*$/, '')
    .trim() || current()?.title || 'Featured games');

  const openGame = async () => {
    const game = current();
    if (!game) return;
    const uuid = await commands.hashUrl(game.href);
    navigate(`/game/${uuid}`, { state: { gameHref: game.href, gameTitle: game.title } });
  };

  const step = (amount: number) => {
    const count = popular().length;
    if (count > 1) setSelected(index => (index + amount + count) % count);
  };

  return (
    <section aria-label="Featured game" class="px-4 sm:px-6">
      <Show when={!loading() && current()} fallback={
        <div class="mx-auto flex min-h-32 w-full max-w-screen-2xl items-center rounded-xl border border-secondary-20/50 bg-popup-background px-5 sm:px-6">
          <div>
            <p class="text-xs font-semibold uppercase tracking-[0.16em] text-accent">Featured games</p>
            <h2 class="mt-2 font-titles text-xl font-semibold text-text">
              {loading() ? 'Finding something to play' : 'Featured games are unavailable'}
            </h2>
            <p class="mt-1 text-sm text-muted">
              {loading() ? 'The catalog is loading.' : 'Browse the catalog below while featured picks load.'}
            </p>
          </div>
        </div>
      }>
        <div class="mx-auto grid w-full max-w-screen-2xl grid-cols-[5.5rem_minmax(0,1fr)] gap-4 overflow-hidden rounded-xl border border-secondary-20/50 bg-popup-background p-4 shadow-sm transition-colors hover:border-accent/35 sm:grid-cols-[7rem_minmax(0,1fr)] sm:gap-5 sm:p-5">
          <div class="aspect-[3/4] overflow-hidden rounded-lg border border-secondary-20/50 bg-background">
            <LazyImage src={current()!.img} alt={`${displayTitle()} cover`} class="h-full w-full" objectFit="cover" />
          </div>

          <div class="flex min-w-0 flex-col justify-center gap-3 py-0.5 sm:gap-3.5">
            <div class="flex min-w-0 items-start justify-between gap-3">
              <div class="min-w-0">
                <span class="inline-flex items-center gap-1.5 text-xs font-semibold uppercase tracking-[0.16em] text-accent">
                  <Star class="size-3.5 fill-current" aria-hidden="true" /> Featured pick
                </span>
                <h2 class="mt-1 line-clamp-2 max-w-3xl font-titles text-xl font-semibold leading-tight text-text sm:text-2xl">
                  <button type="button" onClick={() => void openGame()} class="text-left hover:text-accent focus-visible:outline-2 focus-visible:outline-accent">{displayTitle()}</button>
                </h2>
                <Show when={current()?.title !== displayTitle()}>
                  <p class="mt-1 line-clamp-1 max-w-2xl text-sm text-muted">{current()?.title}</p>
                </Show>
                <Show when={details().tags}>
                  <p class="mt-1 line-clamp-1 text-sm text-muted">{details().tags}</p>
                </Show>
              </div>
              <Show when={popular().length > 1}>
                <div class="flex shrink-0 items-center gap-1.5">
                  <span class="px-1 text-xs tabular-nums text-muted" aria-live="polite">{selected() + 1} / {popular().length}</span>
                  <NavButton label="Previous featured game" onClick={() => step(-1)}><ChevronLeft size={16} /></NavButton>
                  <NavButton label="Next featured game" onClick={() => step(1)}><ChevronRight size={16} /></NavButton>
                </div>
              </Show>
            </div>

            <div class="grid max-w-3xl grid-cols-2 gap-x-4 gap-y-2 sm:grid-cols-3">
              <Show when={details().companies && details().companies !== 'N/A'}><DetailItem icon={<Building2 size={15} />} label="Developer" value={details().companies} /></Show>
              <Show when={details().language && details().language !== 'N/A'}><DetailItem icon={<Languages size={15} />} label="Languages" value={details().language} /></Show>
              <Show when={details().repackSize}><DetailItem icon={<HardDrive size={15} />} label="Download size" value={details().repackSize} /></Show>
            </div>

            <button type="button" onClick={() => void openGame()} class="inline-flex min-h-9 w-fit items-center justify-center gap-2 rounded-lg bg-accent px-3.5 py-1.5 text-sm font-semibold text-text shadow-sm transition hover:brightness-110 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent">
              View game <ArrowRight size={16} aria-hidden="true" />
            </button>
          </div>
        </div>
      </Show>
    </section>
  );
}

function NavButton(props: { label: string; onClick: () => void; children: JSX.Element }) {
  return (
    <button
      type="button"
      onClick={props.onClick}
      aria-label={props.label}
      class="grid size-8 place-items-center rounded-lg border border-secondary-20/60 bg-background/50 text-text transition hover:border-accent/60 hover:bg-background focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent"
    >
      {props.children}
    </button>
  );
}

function DetailItem(props: { icon: JSX.Element; label: string; value: string }) {
  return (
    <div class="flex min-w-0 items-center gap-2.5">
      <div class="shrink-0 rounded-md bg-accent/10 p-1.5 text-accent">{props.icon}</div>
      <div class="min-w-0">
        <p class="text-[10px] uppercase tracking-wider text-muted">{props.label}</p>
        <p class="truncate text-sm font-medium text-text" title={props.value}>{props.value}</p>
      </div>
    </div>
  );
}
