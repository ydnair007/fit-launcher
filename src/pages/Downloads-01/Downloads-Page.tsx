import { Component, createMemo, createSignal, For, Show } from "solid-js";
import { CloudDownload, Compass, Funnel, Magnet, DownloadCloud, Zap, Trash2, ArrowDown, ArrowUp, Activity, AlertTriangle, WifiOff, RefreshCw, X } from "lucide-solid";
import Button from "../../components/UI/Button/Button";
import { useNavigate } from "@solidjs/router";
import InstallQueueStatus from "../../components/InstallQueue/QueueStatus";
import DownloadList from "./Downloads-List";
import { formatSpeed } from "../../helpers/format";
import { DM } from "../../api/manager/api";
import { DownloadSource } from "../../bindings";
import { DownloadsStore } from "../../stores/download";
import { GlobalStatsStore } from "../../stores/globalStats";
import { ManagerStatusStore } from "../../stores/managerStatus";
import { confirm, message } from "@tauri-apps/plugin-dialog";

type FilterType = DownloadSource | "All" | "Active";

const DownloadPage: Component = () => {
    const navigate = useNavigate();
    const [activeFilter, setActiveFilter] = createSignal<FilterType>("All");
    const { jobs } = DownloadsStore;


    // onMount(() => {
    //     setJobs(DM.getAll());
    //     console.log("Jobs: ", DM.getAll())
    // });

    const filteredItems = createMemo(() => {
        const f = activeFilter();
        return jobs().filter((job) => {
            if (f === "All") return true;
            if (f === "Torrent") return job.source === "Torrent";
            if (f === "Ddl") return job.source === "Ddl";
            if (f === "Active") return job.state === "active" || job.state === "installing";
            return true;
        });
    });

    const filterButtonClass = (filter: FilterType) => `inline-flex min-h-10 items-center gap-2 rounded-lg border px-3 py-2 text-sm font-semibold transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent ${activeFilter() === filter
        ? "border-accent/40 bg-accent/12 text-primary"
        : "border-secondary-20/40 bg-popup-background text-muted hover:border-secondary-20/70 hover:text-text"
        }`;

    const downloadStats = createMemo(() => {
        let torrentCount = 0;
        let ddlCount = 0;


        for (const job of jobs()) {
            if (job.source === "Torrent") torrentCount++;
            else ddlCount++;
        }
        return { torrentCount, ddlCount };
    });


    async function deleteAllDownloads() {
        const currentJobs = jobs();
        if (!currentJobs.length || !await confirm(
            `Delete all ${currentJobs.length} downloads and their downloaded files? This cannot be undone.`,
            { title: "Delete All Downloads", kind: "warning" },
        )) return;

        const errors: string[] = [];
        for (const job of currentJobs) {
            const result = await DM.remove(job.id);
            if (result.status === "error") {
                errors.push(`${job.metadata.game_title}: ${result.error}`);
            }
        }
        if (errors.length) {
            await message(errors.join("\n"), {
                title: "Some Downloads Could Not Be Deleted",
                kind: "error",
            });
        }
    }



    const { status: aria2Status, recentErrors, dismissError } = ManagerStatusStore;

    return (
        <main class="min-h-full w-full bg-background px-4 py-6 sm:px-7 sm:py-7">
            <div class="max-w-[1800px] mx-auto">
                <Show when={aria2Status().state === "reconnecting" || aria2Status().state === "disconnected"}>
                    <div
                        class={`flex items-center gap-3 px-4 py-3 rounded-xl border mb-4 ${aria2Status().state === "disconnected"
                            ? "bg-red-500/10 border-red-400/40 text-red-300"
                            : "bg-amber-500/10 border-amber-400/40 text-amber-300"
                            }`}
                    >
                        {aria2Status().state === "disconnected" ? (
                            <WifiOff class="w-5 h-5 shrink-0" />
                        ) : (
                            <RefreshCw class="w-5 h-5 shrink-0 animate-spin" />
                        )}
                        <div class="flex flex-col">
                            <span class="font-bold">
                                {aria2Status().state === "disconnected"
                                    ? "Download engine disconnected"
                                    : "Reconnecting to download engine..."}
                            </span>
                            <Show when={aria2Status().message}>
                                <span class="text-xs opacity-80">{aria2Status().message}</span>
                            </Show>
                        </div>
                    </div>
                </Show>

                <For each={recentErrors()}>
                    {(err) => (
                        <div class="flex items-start gap-3 px-4 py-3 rounded-xl border border-red-400/40 bg-red-500/10 text-red-200 mb-2">
                            <AlertTriangle class="w-5 h-5 shrink-0 mt-0.5" />
                            <div class="flex flex-col flex-1 min-w-0">
                                <span class="font-bold text-sm uppercase tracking-wider opacity-80">
                                    {err.kind.replace(/_/g, " ")}
                                </span>
                                <span class="text-sm break-words">{err.message}</span>
                            </div>
                            <button
                                onClick={() => dismissError(err)}
                                class="p-1 rounded hover:bg-red-500/20 transition-colors shrink-0"
                                aria-label="Dismiss"
                            >
                                <X class="w-4 h-4" />
                            </button>
                        </div>
                    )}
                </For>
            </div>
            <div class="max-w-[1800px] mx-auto mb-7">
                <div class="mb-5 flex flex-col items-start justify-between gap-4 xl:flex-row xl:items-center">
                    <div class="min-w-0">
                        <p class="ml-[3.25rem] text-[11px] font-semibold uppercase tracking-[0.16em] text-accent">Transfer manager</p>
                        <h1 class="flex items-center gap-3 font-titles text-2xl font-semibold tracking-tight text-text sm:text-3xl">
                            <span class="grid size-10 place-items-center rounded-xl bg-accent/10 text-accent">
                                <CloudDownload class="w-5 h-5" />
                            </span>
                            <span class="text-text">Downloads</span>
                        </h1>
                        <p class="ml-[3.25rem] mt-1 text-sm text-muted">{jobs().length} {jobs().length === 1 ? "transfer" : "transfers"} · {GlobalStatsStore.stats()?.numActive ?? 0} active</p>
                    </div>

                    <div role="group" aria-label="Filter downloads" class="flex w-full flex-wrap items-center gap-2 xl:w-auto">
                        <button
                            type="button"
                            aria-pressed={activeFilter() === "All"}
                            onClick={() => setActiveFilter("All")}
                            class={filterButtonClass("All")}
                        >
                            <Funnel class="w-4 h-4 opacity-70" />
                            <span>All</span>
                        </button>

                        <button
                            type="button"
                            aria-pressed={activeFilter() === "Torrent"}
                            onClick={() => setActiveFilter("Torrent")}
                            class={filterButtonClass("Torrent")}
                        >
                            <Magnet class="w-4 h-4 text-blue-400" />
                            <span>Torrents</span>
                            <span class="min-w-5 px-1.5 py-0.5 rounded-md bg-secondary-20/30 text-muted text-xs tabular-nums">{downloadStats().torrentCount}</span>
                        </button>

                        <button
                            type="button"
                            aria-pressed={activeFilter() === "Ddl"}
                            onClick={() => setActiveFilter("Ddl")}
                            class={filterButtonClass("Ddl")}
                        >
                            <DownloadCloud class="w-4 h-4 text-green-400" />
                            <span>Direct</span>
                            <span class="min-w-5 px-1.5 py-0.5 rounded-md bg-secondary-20/30 text-muted text-xs tabular-nums">{downloadStats().ddlCount}</span>
                        </button>

                        <button
                            type="button"
                            aria-pressed={activeFilter() === "Active"}
                            onClick={() => setActiveFilter("Active")}
                            class={filterButtonClass("Active")}
                        >
                            <Zap class="w-4 h-4 text-amber-400" />
                            <span>Active</span>
                            <span class="min-w-5 px-1.5 py-0.5 rounded-md bg-secondary-20/30 text-muted text-xs tabular-nums">{GlobalStatsStore.stats()?.numActive ?? 0}</span>
                        </button>

                        <button
                            type="button"
                            onClick={deleteAllDownloads}
                            class="inline-flex min-h-10 items-center gap-2 rounded-lg border border-red-400/25 bg-red-500/5 px-3 py-2 text-sm font-semibold text-red-300 transition-colors hover:border-red-400/50 hover:bg-red-500/10 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-red-400 disabled:cursor-not-allowed disabled:opacity-50"
                            disabled={jobs().length === 0}
                        >
                            <Trash2 class="w-4 h-4 text-red-400" />
                            <span>Delete All</span>
                        </button>
                    </div>
                </div>

                <div class="mb-5 grid grid-cols-1 gap-3 sm:grid-cols-3">
                    <div class="flex items-center gap-3 rounded-xl border border-secondary-20/45 bg-popup-background px-4 py-3 shadow-sm">
                        <div class="p-2 rounded-lg bg-secondary-20/25 text-primary">
                            <ArrowDown class="w-4 h-4" />
                        </div>
                        <div class="flex flex-col">
                            <span class="text-xs text-muted">Download speed</span>
                            <span class="font-semibold text-base tabular-nums">{formatSpeed(GlobalStatsStore.stats()?.downloadSpeed)}</span>
                        </div>
                    </div>

                    <div class="flex items-center gap-3 rounded-xl border border-secondary-20/45 bg-popup-background px-4 py-3 shadow-sm">
                        <div class="p-2 rounded-lg bg-secondary-20/25 text-primary">
                            <ArrowUp class="w-4 h-4" />
                        </div>
                        <div class="flex flex-col">
                            <span class="text-xs text-muted">Upload speed</span>
                            <span class="font-semibold text-base tabular-nums">{formatSpeed(GlobalStatsStore.stats()?.uploadSpeed)}</span>
                        </div>
                    </div>

                    <div class="flex items-center gap-3 rounded-xl border border-secondary-20/45 bg-popup-background px-4 py-3 shadow-sm">
                        <div class="p-2 rounded-lg bg-secondary-20/25 text-primary">
                            <Activity class="w-4 h-4" />
                        </div>
                        <div class="flex flex-col">
                            <span class="text-xs text-muted">Active transfers</span>
                            <span class="font-semibold text-base tabular-nums">{GlobalStatsStore.stats()?.numActive ?? 0}</span>
                        </div>
                    </div>
                </div>

                {/* Installation Queue Status */}
                <div class="mb-5">
                    <InstallQueueStatus />
                </div>
            </div>

            <div class="max-w-[1800px] mx-auto">
                <DownloadList
                    items={filteredItems}
                    refreshDownloads={async () => {
                        //** 
                        // * nothing :3
                        // */
                    }}
                />
                {jobs().length > 0 && filteredItems().length === 0 && (
                    <div class="rounded-xl border border-dashed border-secondary-20/50 bg-popup/30 px-6 py-12 text-center">
                        <p class="font-semibold text-text">No matching downloads</p>
                        <p class="mt-1 text-sm text-muted">Try another filter to see more of your queue.</p>
                    </div>
                )}
                {jobs().length === 0 && (
                    <div class="flex flex-col items-center justify-center rounded-2xl border border-dashed border-secondary-20/60 bg-popup-background/70 py-20 text-center">
                        <div class="mb-5 p-4 rounded-2xl bg-accent/10">
                            <CloudDownload class="w-10 h-10 text-accent" />
                        </div>
                        <h3 class="text-2xl font-bold mb-2 text-text">No downloads yet</h3>
                        <p class="text-muted/80 max-w-md mb-6">Your download queue is empty. Browse the library to find something to download.</p>
                        <Button label="Browse games" icon={<Compass class="size-4" />} onClick={() => navigate("/discovery-page")} class="py-2.5 px-5" variant="glass" />
                    </div>
                )}
            </div>
        </main>
    );
};

export default DownloadPage;
