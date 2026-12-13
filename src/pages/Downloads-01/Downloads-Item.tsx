import { Component, createMemo, createSignal, Show, onMount, onCleanup, Accessor, createEffect } from "solid-js";
import { HardDrive, ArrowDown, ArrowUp, ChevronUp, ChevronDown, Folder, Pause, Play, Settings, Trash2, RefreshCw, AlertTriangle } from "lucide-solid";
import { InstallationApi } from "../../api/installation/api";
import { installerService } from "../../api/installer/api";
import { listen } from "@tauri-apps/api/event";
import { confirm, message } from "@tauri-apps/plugin-dialog";

import { formatBytes, formatSpeed } from "../../helpers/format";
import Button from "../../components/UI/Button/Button";
import DownloadFiles from "./Download-Files";
import { AggregatedStatus, File, Job } from "../../bindings";
import { DM } from "../../api/manager/api";
import { createStore, reconcile } from "solid-js/store";
import { useToast } from "solid-notifications";

const installationApi = new InstallationApi();

const DownloadItem: Component<{ item: Accessor<Job>; refreshDownloads?: () => Promise<void> }> = (props) => {
    const [filesExpanded, setFilesExpanded] = createSignal(false);
    const [jobStatus, setJobStatus] = createSignal<AggregatedStatus | null>(null);
    const [fileStore, setFileStore] = createStore<Record<string, File>>({});
    const [installState, setInstallState] = createSignal<"idle" | "installing" | "failed" | "success">("idle");
    const [installError, setInstallError] = createSignal<string | null>(null);
    const { notify } = useToast();

    onMount(() => {
        // Prefer the current job snapshot. Local storage is only a fallback because
        // it may describe an older transfer session with no file details.
        const saved = localStorage.getItem(`job-${props.item().id}`);
        if (props.item().status) {
            setJobStatus(props.item().status);
        } else if (saved) {
            try {
                setJobStatus(JSON.parse(saved));
            } catch (error) {
                console.warn("Ignoring invalid cached download status", error);
            }
        }

        // Check initial state from installer service
        if (installerService.isInstallFailed(props.item().id)) {
            setInstallState("failed");
        } else if (installerService.isInstalling(props.item().id)) {
            setInstallState("installing");
        }

        const unsubUpdate = DM.onUpdated((job) => {
            if (job.id === props.item().id) {
                setJobStatus(job.status);
                localStorage.setItem(`job-${job.id}`, JSON.stringify(job.status));
            }
        });

        const unsubComplete = DM.onCompleted((job) => {
            if (job.id === props.item().id) {
                setJobStatus((prev) => prev && { ...prev, state: "complete" });
                localStorage.setItem(`job-${job.id}`, JSON.stringify(jobStatus()));
            }
        });

        const unsubRemove = DM.onRemoved((job) => {
            if (job === props.item().id) {
                setJobStatus(null);
                localStorage.removeItem(`job-${job}`);
                setFileStore({});
            }
        });

        // Listen for installer state changes
        let unsubInstaller: (() => void) | undefined;
        listen<{ jobId: string; state: string; error?: string }>("installer::state::changed", (event) => {
            if (event.payload.jobId === props.item().id) {
                const state = event.payload.state;
                if (state === "installing") {
                    setInstallState("installing");
                    setInstallError(null);
                } else if (state === "failed") {
                    setInstallState("failed");
                    setInstallError(event.payload.error || null);
                } else if (state === "success") {
                    setInstallState("success");
                    setInstallError(null);
                } else if (state === "cleared") {
                    setInstallState("idle");
                    setInstallError(null);
                }
            }
        }).then((unsub) => {
            unsubInstaller = unsub;
        });

        onCleanup(() => {
            unsubUpdate();
            unsubComplete();
            unsubRemove();
            unsubInstaller?.();
        });
    });


    const actionMap = {
        active: { label: "PAUSE", icon: <Pause class="w-5 h-5" /> },
        complete: { label: "INSTALL", icon: <Settings class="w-5 h-5" /> },
        paused: { label: "RESUME", icon: <Play class="w-5 h-5" /> },
        waiting: { label: "RESUME", icon: <Play class="w-5 h-5" /> },
        error: { label: "RESUME", icon: <Play class="w-5 h-5" /> },
        removed: { label: "RESUME", icon: <Play class="w-5 h-5" /> },
        installing: { label: "INSTALLING", icon: <Settings class="w-5 h-5 animate-spin" /> },
        install_failed: { label: "RETRY", icon: <RefreshCw class="w-5 h-5" /> },
    };
    const currentAction = createMemo(() => {
        const state = props.item().state;
        const status = jobStatus();
        const instState = installState();

        // Check installer state first
        if (instState === "installing") {
            return actionMap.installing;
        }
        if (instState === "failed") {
            return actionMap.install_failed;
        }

        if (state === "active" && status?.upload_speed && status.upload_speed > 0 && status.completed_length == status.total_length) {
            return { label: "WAITING FOR PAUSE", icon: <Pause class="w-5 h-5 animate-pulse" /> };
        }

        if (state === "complete") {
            return actionMap.complete;
        }

        return actionMap[state] || actionMap.waiting;
    });

    const toggleAction = async () => {
        const state = props.item().state;
        const id = props.item().id;
        const status = jobStatus();
        const instState = installState();

        try {
            // Handle installer states first
            if (instState === "installing") {
                notify(
                    "Installation is in progress. Please wait.",
                    { type: "info", role: "alert", duration: 3000 }
                );
                return;
            }

            if (instState === "failed") {
                // Retry installation
                await installerService.retryInstall(props.item());
                return;
            }

            switch (state) {
                case "active":
                    {
                        const result = await DM.pause(id);
                        if (result.status === "error") throw new Error(result.error);
                    }
                    break;

                case "complete":
                    if (status?.upload_speed && status.upload_speed > 0 && status.completed_length == status.total_length) {
                        notify(
                            "Upload is still in progress. Pause the torrent before installing.",
                            { type: "warning", role: "alert", duration: false }
                        );
                        return;
                    }
                    await installIfReady();
                    break;

                case "paused":
                case "waiting":
                case "error":
                default:
                    {
                        const result = await DM.resume(id);
                        if (result.status === "error") throw new Error(result.error);
                    }
            }
        } catch (err) {
            console.error("toggleAction failed:", err);
            await message(err instanceof Error ? err.message : String(err), {
                title: "Could Not Update Download",
                kind: "error",
            });
        } finally {
            if (props.refreshDownloads) {
                await props.refreshDownloads();
            }
        }
    };


    createEffect(() => {
        const status = jobStatus();
        if (!status) return;

        const newFiles: Record<string, File> = {};

        for (const fs of Object.values(status.per_file)) {
            for (const f of fs!.files ?? []) {
                newFiles[f.path] = f;
            }
        }

        setFileStore(reconcile(newFiles));
    });

    const displayFiles = createMemo(() => {
        const liveFiles = Object.values(fileStore);
        if (liveFiles.length) return liveFiles;

        const job = props.item();
        if (job.source === "Ddl") {
            return (job.ddl?.files ?? []).map((file, index) => ({
                index,
                path: file.filename,
                length: file.size,
                completedLength: 0,
                selected: true,
                uris: [],
            } as File));
        }

        const torrent = job.torrent;
        if (!torrent) return [];
        const selectedIndices = new Set(torrent.file_indices);
        return torrent.torrent_files
            .filter((file) => selectedIndices.has(file.file_index))
            .map((file) => ({
                index: file.file_index,
                path: String(file.file_name),
                length: file.length,
                completedLength: 0,
                selected: true,
                uris: [],
            } as File));
    });



    async function removeDownload() {
        try {
            const title = props.item().metadata.game_title;
            if (!await confirm(`Delete the downloaded files for "${title}"? This cannot be undone.`, {
                title: "Delete Download",
                kind: "warning",
            })) return;

            const result = await DM.remove(props.item().id);
            if (result.status === "error") throw new Error(result.error);
        } catch (err) {
            console.error("removeDownload failed:", err);
            await message(err instanceof Error ? err.message : String(err), {
                title: "Could Not Delete Download",
                kind: "error",
            });
        } finally {
            if (props.refreshDownloads) await props.refreshDownloads();
        }
    }

    async function installIfReady() {

        try {
            if (props.item().source === "Torrent") {
                await installationApi.startInstallation(props.item());
            } else {
                await installationApi.startExtractionDdl(props.item());
            }
        } catch (err) {
            console.error("installIfReady failed:", err);
        }
    }

    const ddlTotalSize = () =>
        props.item().source === "Ddl"
            ? props.item().ddl!.files.reduce((acc, f) => acc + f.size, 0)
            : jobStatus()?.total_length ?? 0;

    const completedLength = () => jobStatus()?.completed_length ?? 0;

    const progressPercentage = () => {
        const total = ddlTotalSize();
        const completed = completedLength();

        if (total === 0) return 0;
        return Math.min((completed / total) * 100, 100).toFixed(1);
    };

    const progressValue = () => {
        const percentage = props.item().source === "Ddl"
            ? Number(progressPercentage())
            : jobStatus()?.progress_percentage ?? 0;
        return Math.max(0, Math.min(100, percentage));
    };

    const progressLabel = () => {
        if (installState() === "failed") return "Installation failed";
        if (installState() === "installing" || props.item().state === "installing") return "Installing";

        switch (props.item().state) {
            case "active": return "Downloading";
            case "waiting": return "Queued";
            case "paused": return "Paused";
            case "error": return "Needs attention";
            case "complete": return "Download complete";
            case "removed": return "Removed";
            default: return "Waiting";
        }
    };

    return (
        <div class="overflow-hidden rounded-xl border border-secondary-20/45 bg-popup-background shadow-sm transition-colors hover:border-accent/35">
            <div class="flex flex-col md:flex-row">
                <div class="flex items-center gap-3 border-b border-secondary-20/30 p-4 md:w-[310px] md:shrink-0 md:border-b-0 md:border-r xl:w-[350px]">
                    <img
                        src={props.item().game.img}
                        alt={props.item().game.title}
                                class="h-14 w-14 shrink-0 rounded-lg border border-secondary-20/40 object-cover"
                    />
                    <div class="flex-1 min-w-0">
                        <span class={`inline-flex items-center px-2 py-0.5 rounded-md text-[10px] font-semibold tracking-wide ${props.item().source === "Torrent"
                            ? "bg-blue-500/10 text-blue-300"
                            : "bg-purple-500/10 text-purple-300"
                            }`}>
                            {props.item().source === "Torrent" ? "TORRENT" : "DIRECT"}
                        </span>
                        <h3 class="mt-1 font-semibold leading-snug line-clamp-2 text-text">
                            {props.item().game.title}
                        </h3>
                        <div class="flex items-center gap-1.5 mt-1 text-xs text-muted">
                            <HardDrive class="w-3.5 h-3.5 opacity-70" />
                            <span>
                                {
                                    props.item().source === "Ddl"
                                        ? formatBytes(ddlTotalSize())
                                        : formatBytes(jobStatus()?.total_length)}
                            </span>
                        </div>
                    </div>
                </div>

                <div class="flex-1 flex flex-col">
                    <div class="flex flex-col sm:flex-row items-stretch sm:items-center gap-4 p-4">
                        {/* Speeds */}
                        <div class="flex shrink-0 gap-4 sm:gap-5">
                            <div class="flex items-center gap-2 min-w-[92px]">
                                <div class="p-1.5 rounded-md bg-secondary-20/25">
                                    <ArrowDown class="w-4 h-4 text-primary" />
                                </div>
                                <div class="text-sm">
                                    <p class="text-[11px] text-muted">Download</p>
                                    <p class="font-semibold text-text tabular-nums">
                                        {formatSpeed(jobStatus()?.download_speed)}
                                    </p>
                                </div>
                            </div>

                            <div class="flex items-center gap-2 min-w-[92px]">
                                <div class="p-1.5 rounded-md bg-secondary-20/25">
                                    <ArrowUp class="w-4 h-4 text-primary" />
                                </div>
                                <div class="text-sm">
                                    <p class="text-[11px] text-muted">Upload</p>
                                    <p class="font-semibold text-text tabular-nums">
                                        {formatSpeed(jobStatus()?.upload_speed)}
                                    </p>
                                </div>
                            </div>
                        </div>

                        {/* Progress bar */}
                        <div class="flex-1 min-w-0 w-full">
                            <div class="flex justify-between text-xs text-muted mb-1.5">
                                <span>
                                    {installState() === "failed" ? (
                                        <span
                                            class="flex items-center gap-1 text-red-400 font-medium cursor-help"
                                            title={installError() || "Installation failed"}
                                        >
                                            <AlertTriangle class="w-3 h-3" />
                                            <span>Failed</span>
                                            <Show when={installError()}>
                                                <span class="text-xs opacity-70">(hover for details)</span>
                                            </Show>
                                        </span>
                                    ) : installState() === "installing" || props.item().state === "installing" ? (
                                        <span class="text-accent">Installing...</span>
                                    ) : (
                                        progressLabel()
                                    )}
                                </span>
                                <span class="font-semibold text-text tabular-nums">{progressValue().toFixed(1)}%</span>
                            </div>
                            <div class="h-2 w-full overflow-hidden rounded-full bg-secondary-20/35">
                                <div
                                class={`h-full rounded-full transition-all duration-300 ease-out ${installState() === "failed"
                                        ? "bg-red-400"
                                        : installState() === "installing"
                                            ? "bg-accent animate-pulse"
                                            : "bg-accent"
                                        }`}
                                    style={{ width: `${progressValue()}%` }}
                                />
                            </div>
                        </div>

                        {/* Buttons */}
                        <div class="flex items-center gap-1.5 sm:ml-auto">
                            <Button
                                variant="bordered"
                                size="sm"
                                onClick={toggleAction}
                                label={currentAction().label}
                                icon={currentAction().icon}
                                class={installState() === "failed" ? "!border-red-400/50 !text-red-400 hover:!bg-red-500/10" : ""}
                            />


                            <Button
                                variant="glass"
                                size="sm"
                                onClick={() => setFilesExpanded(!filesExpanded())}
                                icon={
                                    filesExpanded() ? (
                                        <ChevronUp class="w-4 h-4" />
                                    ) : (
                                        <ChevronDown class="w-4 h-4" />
                                    )
                                }
                                aria-label={filesExpanded() ? "Hide download files" : "Show download files"}
                                title={filesExpanded() ? "Hide download files" : "Show download files"}
                                class="!px-3 !py-2 hover:bg-secondary-20/30"
                            />

                            <Button
                                variant="bordered"
                                size="sm"
                                onClick={removeDownload}
                                icon={<Trash2 class="w-4 h-4 text-red-400" />}
                                aria-label={`Remove ${props.item().game.title} download`}
                                title="Remove download"
                                class="!px-3 !py-2 hover:bg-red-500/10 !border-red-400/25 !hover:border-red-400/60"
                            />
                        </div>
                    </div>
                </div>
            </div>

            <Show when={filesExpanded()}>

                <div
                    class="max-h-[420px] overflow-y-auto border-t border-secondary-20/30"
                >
                    <h4 class="text-sm font-semibold text-text flex items-center gap-2 px-4 pt-4">
                        <Folder class="w-4 h-4" />
                        Downloading Files <span class="text-xs font-normal text-muted">({displayFiles().length})</span>
                    </h4>
                    <Show when={displayFiles().length > 0} fallback={
                        <p class="px-4 py-4 text-sm text-muted">File details are not available yet. They will appear when the download service reports them.</p>
                    }>
                        <DownloadFiles gameFiles={Object.fromEntries(displayFiles().map(file => [file.path, file]))} />
                    </Show>
                </div>
            </Show>
        </div>
    );
};

export default DownloadItem;
