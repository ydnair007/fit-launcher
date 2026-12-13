import { createSignal, createMemo, For, Show } from 'solid-js';
import { useNavigate } from '@solidjs/router';
import type { Game } from '../../../bindings';
import { commands } from '../../../bindings';
import { Bookmark, BookmarkCheck, Star } from 'lucide-solid';
import { LibraryApi } from '../../../api/library/api';
import { useToast } from 'solid-notifications';
import LazyImage from '../../../components/LazyImage/LazyImage';
import { parseGameSize, formatBytesToSize } from '../../../helpers/gameFilters';

const library = new LibraryApi();

interface DiscoveryRowProps {
    game: Game;
    isFavorite: boolean;
}

export default function DiscoveryRow(props: DiscoveryRowProps) {
    const navigate = useNavigate();
    const { notify } = useToast();
    const [isFavorite, setIsFavorite] = createSignal(props.isFavorite);

    const repackSize = createMemo(() => {
        const bytes = parseGameSize(props.game.details || '', 'repack');
        return bytes > 0 ? formatBytesToSize(bytes) : null;
    });

    const displayTitle = createMemo(() =>
        props.game.title?.replace(/\s*[:\-]\s*$/, '').replace(/\(.*?\)/g, '').replace(/[\–].*$/, '').trim() || props.game.title
    );

    const descriptionSnippet = createMemo(() => {
        const desc = props.game.description;
        if (!desc) return '';
        return desc.length > 150 ? `${desc.slice(0, 150).trim()}...` : desc;
    });

    const tags = createMemo(() => props.game.tag?.split(',').map(t => t.trim()).slice(0, 4) || []);

    // Use first secondary image (in-game screenshot) as background, fallback to main image
    const backgroundImage = createMemo(() =>
        props.game.secondary_images?.[0] || props.game.img
    );

    const handleGoToGame = async () => {
        try {
            const uuid = await commands.hashUrl(props.game.href);
            navigate(`/game/${uuid}`, { state: { gameHref: props.game.href, gameTitle: props.game.title } });
        } catch (error) {
            console.error("Failed to open game details:", error);
            notify("Could not open this game's details. Please try again.", { type: "error" });
        }
    };



    const toggleFavorite = async (e: MouseEvent) => {
        e.stopPropagation();
        const newState = !isFavorite();
        setIsFavorite(newState);
        try {
            if (newState) {
                await library.addGameToCollection("games_to_download", props.game);
                notify(`Added to favorites`, { type: "success" });
            } else {
                await library.removeGameToDownload(props.game.title);
                notify(`Removed from favorites`, { type: "success" });
            }
        } catch {
            setIsFavorite(!newState);
            notify("Error updating favorites", { type: "error" });
        }
    };

    return (
        <article
            class="group relative flex h-full cursor-pointer flex-col overflow-hidden rounded-xl border border-secondary-20/45 bg-popup-background shadow-sm transition duration-200 hover:-translate-y-0.5 hover:border-accent/55 hover:shadow-lg hover:shadow-black/15 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent"
            role="link"
            tabIndex={0}
            aria-label={`View ${props.game.title}`}
            onClick={() => void handleGoToGame()}
            onKeyDown={(event) => {
                if (event.target !== event.currentTarget) return;
                if (event.key === 'Enter' || event.key === ' ') {
                    event.preventDefault();
                    void handleGoToGame();
                }
            }}
        >
            <div class="relative aspect-[16/10] overflow-hidden bg-secondary-20/30">
                <LazyImage
                    src={backgroundImage()}
                    alt=""
                    class="h-full w-full transition-transform duration-300 group-hover:scale-[1.03]"
                    objectFit="cover"
                />
                <div class="pointer-events-none absolute inset-0 bg-gradient-to-t from-black/70 via-black/5 to-transparent" />
                <Show when={isFavorite()}>
                    <span class="absolute left-3 top-3 inline-flex items-center gap-1 rounded-full border border-white/15 bg-black/65 px-2.5 py-1 text-xs font-medium text-white">
                        <Star class="h-3 w-3 fill-current text-accent" /> Saved
                    </span>
                </Show>
                <Show when={repackSize()}>
                    <span class="absolute bottom-3 right-3 rounded-md border border-white/10 bg-black/75 px-2 py-1 text-xs font-semibold text-white shadow-sm">
                        {repackSize()}
                    </span>
                </Show>
            </div>

            <div class="flex flex-1 flex-col p-4">
                <h3 class="line-clamp-2 font-titles text-base font-semibold leading-snug text-text" title={props.game.title}>
                    {displayTitle()}
                </h3>
                <div class="mt-2 flex min-h-6 flex-wrap gap-1.5">
                    <For each={tags()}>
                        {(tag) => (
                            <span class="rounded-full border border-secondary-20/50 bg-secondary/10 px-2 py-0.5 text-[11px] text-muted">
                                {tag}
                            </span>
                        )}
                    </For>
                </div>
                <p class="mt-3 line-clamp-3 flex-1 text-sm leading-relaxed text-muted">
                    {descriptionSnippet() || 'No description available'}
                </p>

                <div class="mt-4 flex items-center justify-between border-t border-secondary-20/30 pt-3">
                    <button
                        onClick={toggleFavorite}
                        class="inline-flex h-9 w-9 items-center justify-center rounded-lg border border-secondary-20/40 text-muted transition-colors hover:border-accent/50 hover:text-accent"
                        title={isFavorite() ? "Remove from wishlist" : "Add to wishlist"}
                        aria-label={isFavorite() ? "Remove from wishlist" : "Add to wishlist"}
                    >
                        {isFavorite()
                            ? <BookmarkCheck class="h-4 w-4 text-accent" />
                            : <Bookmark class="h-4 w-4" />
                        }
                    </button>
                    <button
                        onClick={(e) => { e.stopPropagation(); void handleGoToGame(); }}
                        class="rounded-lg bg-accent px-3.5 py-2 text-sm font-semibold text-text transition hover:brightness-110 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent"
                    >
                        View details
                    </button>
                </div>
            </div>
        </article>
    );
}
