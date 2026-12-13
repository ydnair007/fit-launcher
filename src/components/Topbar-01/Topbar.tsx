import { A } from "@solidjs/router";
import { Compass, Download, Gamepad2, Home, Library, Maximize2, Minimize2, Minus, Settings, X } from "lucide-solid";
import { createSignal, onCleanup, onMount, Show } from "solid-js";
import Searchbar from "./Topbar-Components-01/Searchbar-01/Searchbar";
import { listen, Event } from "@tauri-apps/api/event";
import { LogicalSize } from "@tauri-apps/api/window";
import { getCurrentWebviewWindow } from "@tauri-apps/api/webviewWindow";
import { sendNotification, isPermissionGranted, requestPermission } from "@tauri-apps/plugin-notification";
import createBasicChoicePopup from "../../Pop-Ups/Basic-Choice-PopUp/Basic-Choice-PopUp";
import { GlobalSettingsApi } from "../../api/settings/api";
import { commands } from "../../bindings";
import { routeHistory } from "../../stores/routeStore";
import { hideCharacterArtwork } from "../../stores/characterArtwork";
import { message } from "@tauri-apps/plugin-dialog";

export default function Topbar() {
  const [isMaximized, setIsMaximized] = createSignal(false);
  const [isFullscreen, setIsFullscreen] = createSignal(false);

  const isActive = (path: string) => {
    return routeHistory.at(-1) === path;
  };

  const appWindow = getCurrentWebviewWindow();
  const windowSizeKey = "main-window-size";
  let unlistenResize: (() => void) | undefined;
  let unlistenNetworkFailure: (() => void) | undefined;
  let unlistenScrapingFailure: (() => void) | undefined;
  const handleGlobalKeyDown = async (e: KeyboardEvent) => {
    if (e.key !== "F11") return;
    e.preventDefault();
    try {
      await toggleFullscreen();
    } catch (error) {
      console.error("Could not toggle fullscreen:", error);
    }
  };
  let resizeVersion = 0;
  let disposed = false;

  async function restoreWindowSize() {
    const saved = localStorage.getItem(windowSizeKey);
    if (!saved) return;

    try {
      const [width, height] = saved.split(",").map(Number);
      if (!(Number.isFinite(width) && width > 0 && Number.isFinite(height) && height > 0)) {
        return;
      }
      await appWindow.setSize(new LogicalSize(
        Math.min(width, screen.availWidth || width),
        Math.min(height, screen.availHeight || height),
      ));
    } catch (err) {
      console.warn("Could not restore the main window size:", err);
    }
  }

  onCleanup(() => {
    disposed = true;
    unlistenResize?.();
    unlistenNetworkFailure?.();
    unlistenScrapingFailure?.();
    document.removeEventListener("keydown", handleGlobalKeyDown);
  });

  async function handleWindowClose() {
    try {
      const settings = await GlobalSettingsApi.getGamehubSettings();

      if (settings.close_to_tray) {
        await appWindow.hide();

        let permissionGranted = await isPermissionGranted();
        if (!permissionGranted) {
          const permission = await requestPermission();
          permissionGranted = permission === "granted";
        }
        if (permissionGranted) {
          await sendNotification({
            title: "FitLauncher is running in the tray",
            body: "The app was minimized to the system tray. You can change this behavior in Settings."
          });
        }
        return;
      }

      // Close instantly mode - check if controller is running
      const controllerRunning = await commands.isControllerRunning();

      if (controllerRunning) {
        // Warn user that controller will be killed
        createBasicChoicePopup({
          infoTitle: "Installation In Progress",
          infoMessage: "An installation is currently running. Closing will stop the installation.\n\nAre you sure you want to exit?",
          confirmLabel: "Exit Anyway",
          cancelLabel: "Cancel",
          action: async () => {
            await commands.quitApp();
          },
        });
        return;
      }

      // No controller running, exit immediately
      await commands.quitApp();
    } catch (error) {
      console.error("Could not close Fit Launcher:", error);
      await message("Fit Launcher could not close cleanly. Please try again.", {
        title: "Could Not Close",
        kind: "error",
      });
    }
  }

  async function handleMaximize() {
    if (isFullscreen()) {
      await appWindow.setFullscreen(false);
      setIsFullscreen(false);
      if (isMaximized()) {
        await appWindow.maximize();
      }
    } else {
      await appWindow.toggleMaximize();
      const maximized = await appWindow.isMaximized();
      setIsMaximized(maximized);
    }
  }

  async function toggleFullscreen() {
    if (isMaximized()) {
      await appWindow.toggleMaximize();
    }
    const newFullscreenState = !isFullscreen();
    await appWindow.setFullscreen(newFullscreenState);
    setIsFullscreen(newFullscreenState);

    if (newFullscreenState) {

      const wasMaximized = await appWindow.isMaximized();
      setIsMaximized(wasMaximized);
    } else {

      if (isMaximized()) {
        await appWindow.maximize();
      }
    }
  }



  onMount(async () => {
    await restoreWindowSize();
    if (disposed) return;
    setIsMaximized(await appWindow.isMaximized());
    setIsFullscreen(await appWindow.isFullscreen());

    const stop = await appWindow.onResized(async ({ payload }) => {
      const version = ++resizeVersion;
      const [fullscreen, maximized, minimized, scale] = await Promise.all([
        appWindow.isFullscreen(), appWindow.isMaximized(), appWindow.isMinimized(),
        appWindow.scaleFactor(),
      ]);
      if (disposed || version !== resizeVersion) return;
      setIsFullscreen(fullscreen);
      setIsMaximized(maximized);

      const { width, height } = payload.toLogical(scale);
      if (!fullscreen && !maximized && !minimized && width > 0 && height > 0) {
        localStorage.setItem(windowSizeKey, `${width},${height}`);
      }
    });
    if (disposed) {
      stop();
      return;
    }
    unlistenResize = stop;

    document.addEventListener("keydown", handleGlobalKeyDown);

    unlistenNetworkFailure = await listen('network-failure', (event: Event<{ message: string }>) => {
      console.error(`Network failure: ${event.payload.message}`);
    });
    if (disposed) {
      unlistenNetworkFailure();
      unlistenNetworkFailure = undefined;
      return;
    }

    unlistenScrapingFailure = await listen('scraping_failed_event', (event: Event<{ message: string }>) => {
      console.error('Scraping failed:', event.payload.message);
    });
    if (disposed) {
      unlistenScrapingFailure();
      unlistenScrapingFailure = undefined;
    }

  });

  const navClass = (path: string) => `relative flex h-10 items-center gap-3 rounded-xl border px-3 text-[13px] font-medium transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent ${
    isActive(path)
      ? "border-secondary-20/70 bg-secondary-20/45 font-semibold text-text shadow-[inset_2px_0_0_var(--color-accent)]"
      : "border-transparent text-muted hover:bg-secondary-20/40 hover:text-text"
  } max-[760px]:justify-center max-[760px]:px-0`;

  const navIconClass = (path: string) => isActive(path) ? "text-accent" : "text-muted";
  const navHeadingClass = "px-3 pb-2 text-[10px] font-semibold uppercase tracking-[0.14em] text-muted max-[760px]:hidden";

  return (
    <>
      <header class="fixed inset-x-0 top-0 z-40 flex h-14 select-none items-center gap-4 border-b border-secondary-20/50 bg-popup-background/95 pl-5 pr-0 backdrop-blur-sm" data-tauri-drag-region>
        <div class="flex w-52 shrink-0 items-center gap-3 max-[760px]:w-16 max-[760px]:justify-center">
          <Show when={!hideCharacterArtwork()} fallback={
            <div class="grid h-8 w-8 shrink-0 place-items-center rounded-lg border border-secondary-20 text-accent">
              <Gamepad2 class="size-5" role="img" aria-label="Fit Launcher" />
            </div>
          }>
            <img src="/Square310x310Logo.png" alt="Fit Launcher" class="h-8 w-8 shrink-0 rounded-lg object-cover" style="-webkit-app-region: no-drag;" />
          </Show>
          <span class="text-sm font-bold tracking-wide text-text max-[760px]:hidden">Fit Launcher</span>
        </div>

        <div class="min-w-0 flex-1 px-2" style="-webkit-app-region: no-drag;">
          <div class="mx-auto max-w-2xl"><Searchbar isTopBar={true} /></div>
        </div>
        <div class="flex h-full shrink-0 items-stretch gap-0" style="-webkit-app-region: no-drag;">
          <button id="titlebar-minimize" onClick={() => appWindow.minimize()} class="grid h-full w-12 place-items-center text-muted transition-colors hover:bg-secondary-20/50 hover:text-text focus-visible:outline-2 focus-visible:outline-accent" title="Minimize" aria-label="Minimize window"><Minus size={16} /></button>
          <button id="titlebar-maximize" class="grid h-full w-12 place-items-center text-muted transition-colors hover:bg-secondary-20/50 hover:text-text focus-visible:outline-2 focus-visible:outline-accent" onClick={handleMaximize} title={isFullscreen() ? "Exit Fullscreen" : isMaximized() ? "Restore Down" : "Maximize"} aria-label={isFullscreen() ? "Exit fullscreen" : isMaximized() ? "Restore window" : "Maximize window"}>
            <Show when={isFullscreen() || isMaximized()} fallback={<Maximize2 size={16} />}><Minimize2 size={16} /></Show>
          </button>
          <button id="titlebar-close" onClick={handleWindowClose} class="grid h-full w-12 place-items-center text-muted transition-colors hover:bg-red-500 hover:text-white focus-visible:outline-2 focus-visible:outline-accent" title="Close" aria-label="Close window"><X size={16} /></button>
        </div>
      </header>

      <aside class="fixed bottom-0 left-0 top-14 z-30 flex w-52 flex-col border-r border-secondary-20/50 bg-popup-background px-3 py-5 max-[760px]:w-16 max-[760px]:items-center max-[760px]:px-2">
        <nav aria-label="Main navigation" class="flex w-full flex-col gap-5">
          <section class="flex flex-col gap-1" aria-label="Browse">
            <p class={navHeadingClass}>Browse</p>
            <A href="/" class={navClass("/")} end title="GameHub"><Home size={18} class={navIconClass("/")} /><span class="max-[760px]:hidden">GameHub</span></A>
            <A href="/discovery-page" class={navClass("/discovery-page")} title="Discovery"><Compass size={18} class={navIconClass("/discovery-page")} /><span class="max-[760px]:hidden">Discovery</span></A>
          </section>
          <section class="flex flex-col gap-1" aria-label="Your collection">
            <p class={navHeadingClass}>Your collection</p>
            <A href="/library" class={navClass("/library")} title="Library"><Library size={18} class={navIconClass("/library")} /><span class="max-[760px]:hidden">Library</span></A>
            <A href="/downloads-page" class={navClass("/downloads-page")} title="Downloads"><Download size={18} class={navIconClass("/downloads-page")} /><span class="max-[760px]:hidden">Downloads</span></A>
          </section>
        </nav>
        <div class="mt-auto border-t border-secondary-20 pt-3">
          <A href="/settings" class={navClass("/settings")} title="Settings"><Settings size={18} class={navIconClass("/settings")} /><span class="max-[760px]:hidden">Settings</span></A>
        </div>
      </aside>
    </>
  );
}
