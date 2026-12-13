import { createSignal, createEffect, Show, onMount, For, onCleanup } from "solid-js";
import { useNavigate } from "@solidjs/router";
import { Search, X, Sparkles, Loader2 } from "lucide-solid";
import { commands } from "../../../../bindings";
import { listen } from "@tauri-apps/api/event";

interface SearchbarProps {
  isTopBar?: boolean;
  setSearchValue?: (value: string) => void;
  class?: string;
}

interface SearchIndexEntry {
  slug: string;
  title: string;
  href: string;
}

export default function Searchbar(props: SearchbarProps) {
  const isTopBar = props.isTopBar ?? true;
  const setSearchValue = props.setSearchValue;
  const navigate = isTopBar ? useNavigate() : undefined;

  const [clicked, setClicked] = createSignal(false);
  const [searchTerm, setSearchTerm] = createSignal("");
  const [searchResults, setSearchResults] = createSignal<SearchIndexEntry[]>([]);
  const [indexLoading, setIndexLoading] = createSignal(false);
  const [indexError, setIndexError] = createSignal<string | null>(null);
  const [showDragonBallSVG, setShowDragonBallSVG] = createSignal(false);
  const [isFocused, setIsFocused] = createSignal(false);
  const [highlightedIndex, setHighlightedIndex] = createSignal(-1);
  let debounceTimer: number | undefined;
  let queryVersion = 0;
  let disposed = false;
  let readyUnlisten: (() => void) | undefined;
  let errorUnlisten: (() => void) | undefined;

  onMount(async () => {
    // Check if URL has a search parameter
    const urlParameter = getUrlParameter("url");
    if (urlParameter !== "") {
      setSearchTerm(urlParameter);
      filterResults(urlParameter);
    }

    let receivedSearchStatus = false;
    const unlistenReady = await listen("search-index-ready", () => {
      receivedSearchStatus = true;
      setIndexError(null);
      if (searchTerm().trim()) void filterResults(searchTerm());
    });
    if (disposed) {
      unlistenReady();
      return;
    }
    readyUnlisten = unlistenReady;

    const unlistenError = await listen<string>("search-index-error", (event) => {
      receivedSearchStatus = true;
      if (searchResults().length === 0) {
        setIndexError(event.payload || "Search index error");
      }
    });
    if (disposed) {
      unlistenError();
      return;
    }
    errorUnlisten = unlistenError;

    try {
      const { searchError } = await commands.catalogStartupProgress();
      if (!disposed && !receivedSearchStatus && searchError && searchResults().length === 0) {
        setIndexError(searchError);
      }
    } catch (err) {
      console.error("Could not read catalog startup status:", err);
    }
  });

  onCleanup(() => {
    disposed = true;
    queryVersion++;
    readyUnlisten?.();
    errorUnlisten?.();
    clearTimeout(debounceTimer);
  });

  function getUrlParameter(name: string): string {
    const regex = new RegExp("[\\?&]" + name + "=([^&#]*)");
    const results = regex.exec(window.location.search);
    return results ? decodeURIComponent(results[1].replace(/\+/g, " ")) : "";
  }

  function clearSearch() {
    queryVersion++;
    setIndexLoading(false);
    setSearchTerm("");
    setSearchResults([]);
    setClicked(false);
    if (debounceTimer !== undefined) {
      clearTimeout(debounceTimer);
    }
  }

  createEffect(() => {
    setShowDragonBallSVG(searchTerm().toLowerCase().includes("dragon ball"));
  });

  async function filterResults(query: string) {
    if (!query.trim()) {
      setSearchResults([]);
      return;
    }

    const version = ++queryVersion;
    setIndexLoading(true);
    try {
      const result = await commands.querySearchIndex(query);
      if (version !== queryVersion) return;
      if (result.status === "ok") {
        setSearchResults(result.data);
        setIndexError(null);
      } else {
        console.error("Search query failed:", result.error);
        setSearchResults([]);
        setIndexError((previous) => previous ?? "The search index could not be read.");
      }
    } catch (err) {
      if (version !== queryVersion) return;
      console.error("Search error:", err);
      setSearchResults([]);
      setIndexError((previous) => previous ?? "The search index could not be read.");
    } finally {
      if (version === queryVersion) setIndexLoading(false);
    }
  }

  function handleInputChange(event: Event) {
    const target = event.target as HTMLInputElement;
    const value = target.value;
    queryVersion++;
    setSearchTerm(value);

    // Clear previous debounce timer
    if (debounceTimer !== undefined) {
      clearTimeout(debounceTimer);
    }

    if (!value.trim()) {
      clearSearch();
      return;
    }

    // Debounce the search
    debounceTimer = window.setTimeout(() => {
      filterResults(value);
    }, 150);
  }

  async function handleGoToGamePage(entry: SearchIndexEntry) {
    if (!clicked()) {
      setClicked(true);

      if (isTopBar && navigate) {
        const uuid = await commands.hashUrl(entry.href);
        navigate(`/game/${uuid}`, {
          state: { gameHref: entry.href, gameTitle: entry.title, filePath: "" }
        });
        clearSearch();
      } else if (!isTopBar && setSearchValue) {
        setSearchTerm(entry.title);
        setSearchResults([]);
        setSearchValue(entry.href);
        setClicked(false);
      }
    }
  }

  createEffect(() => {
    searchTerm();
    setHighlightedIndex(-1);
  });


  return (
    <div class={`relative mx-auto w-full ${isTopBar ? "max-w-2xl" : "max-w-sm"}`}>
      {/* Search Bar */}
      <div class={`
        relative flex h-10 items-center overflow-hidden rounded-xl border bg-background/60
        transition-colors duration-150
        ${isFocused() ?
          'border-accent ring-2 ring-accent/15' :
          'border-secondary-20 hover:border-secondary-30'}
      `}>
        <div class="pointer-events-none absolute left-3.5 text-muted">
          <Show when={!indexLoading()} fallback={
            <Loader2 size={17} class="animate-spin" />
          }>
            <Search size={17} class={isFocused() ? "text-accent" : ""} />
          </Show>
        </div>

        <input
          type="text"
          placeholder="Search games"
          value={searchTerm()}
          onInput={handleInputChange}
          onFocus={() => setIsFocused(true)}
          onBlur={() => setIsFocused(false)}
          role="combobox"
          aria-label="Search games"
        aria-busy={indexLoading()}
          aria-autocomplete="list"
          aria-expanded={searchResults().length > 0 && !indexLoading()}
          aria-controls="game-search-results"
          aria-activedescendant={highlightedIndex() >= 0 ? `game-search-option-${highlightedIndex()}` : undefined}
          autocomplete="off"
          onKeyDown={(e) => {
            const results = searchResults();
            const index = highlightedIndex();

            if (e.key === "Tab") {
              e.preventDefault();
              const targetIndex = index >= 0 ? index : 0;
              if (results[targetIndex]) {
                handleGoToGamePage(results[targetIndex]);
              }
            }

            if (e.key === "ArrowDown") {
              e.preventDefault();
              setHighlightedIndex((prev) => Math.min(prev + 1, results.length - 1));
            }

            if (e.key === "ArrowUp") {
              e.preventDefault();
              setHighlightedIndex((prev) => Math.max(prev - 1, 0));
            }

            if (e.key === "Enter") {
              e.preventDefault();
              const targetIndex = index >= 0 ? index : 0;
              if (results[targetIndex]) {
                handleGoToGamePage(results[targetIndex]);
              }
            }
          }}
          class={`
            h-full min-w-0 w-full bg-transparent pl-10 pr-10
            text-sm text-text placeholder:text-muted/70
            focus:outline-none
  `}
        />


        <Show when={searchTerm().length > 0}>
          <button
            type="button"
            aria-label="Clear search"
            tabIndex={-1}
            onClick={clearSearch}
            class={`
              absolute right-2 grid size-7 place-items-center rounded-lg
              text-muted transition-colors hover:bg-secondary-20/50 hover:text-text
            `}
          >
            <X size={16} />
          </button>
        </Show>

        <Show when={showDragonBallSVG()}>
          <div class="pointer-events-none absolute right-10 text-accent">
            <Sparkles size={16} />
          </div>
        </Show>
      </div>

      {/* Error Message */}
      <Show when={indexError() !== null && !indexLoading()}>
        <div role="status" class="absolute z-50 mt-2 w-full rounded-xl border border-red-500/30 bg-popup-background p-3 text-sm text-red-400 shadow-lg">
          Search index unavailable: {indexError()}
        </div>
      </Show>

      {/* Search Results */}
      <Show when={searchResults().length > 0 && !indexLoading()}>
        <div class="absolute z-50 mt-2 max-h-80 w-full overflow-y-auto rounded-xl border border-secondary-20/60 bg-popup-background shadow-xl shadow-black/20 no-scrollbar">
          <ul id="game-search-results" role="listbox" aria-label="Search results" class="py-1">
            <For each={searchResults()}>
              {(result, index) => {
                let itemRef: HTMLButtonElement | undefined;

                createEffect(() => {
                  if (index() === highlightedIndex() && itemRef) {
                    itemRef.scrollIntoView({ block: "nearest" });
                  }
                });

                return (
                  <li>
                    <button
                      id={`game-search-option-${index()}`}
                      type="button"
                      role="option"
                      aria-selected={index() === highlightedIndex()}
                      ref={itemRef}
                      onClick={() => handleGoToGamePage(result)}
                      class={`
                        flex min-h-10 w-full items-center gap-2.5 px-3.5 py-2.5 text-left
                        text-sm text-text transition-colors focus-visible:outline-2 focus-visible:outline-accent
                        ${index() === highlightedIndex()
                          ? 'bg-secondary-20/50 text-accent'
                          : 'hover:bg-secondary-20/30'}
                      `}
                    >
                      <Search size={14} class="shrink-0 text-muted" />
                      <span class="truncate">{result.title}</span>
                    </button>
                  </li>
                );
              }}
            </For>
          </ul>
        </div>
      </Show>
    </div>
  );
}
