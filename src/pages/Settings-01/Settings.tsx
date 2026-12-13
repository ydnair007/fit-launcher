import { type JSX } from "solid-js";
import DownloadConfigurationPage from "./Settings-Categories/Download/Download";
import GlobalSettingsPage from "./Settings-Categories/Global/GlobalSettingsPage";
import DebridSettingsPage from "./Settings-Categories/Debrid/DebridSettings";
import {
  Settings,
  Globe,
  Network,
  Gauge,
  Magnet,
  Cpu,
  Monitor,
  HardDriveDownload,
  Archive,
  Info,
  Zap,
} from "lucide-solid";
import type {
  SettingsPart,
  GlobalSettingsPart,
  SettingsGroup,
  DownloadSettingsPart,
} from "../../types/settings/types";
import { SettingsProvider, useSettingsContext } from "./SettingsContext";

function SettingsFull(): JSX.Element {
  return (
    <SettingsProvider>
      <div class="grid h-full min-h-0 w-full grid-cols-1 bg-background md:grid-cols-[15rem_minmax(0,1fr)]">
        <SettingsSidebar />
        <main class="min-h-0 min-w-0 overflow-y-auto bg-background px-4 py-5 md:px-7 md:py-7">
          <SettingsContent />
        </main>
      </div>
    </SettingsProvider>
  );
}

function SettingsContent(): JSX.Element {
  const { activeCategory, activeGroup } = useSettingsContext();

  const contentMap: Record<SettingsGroup, () => JSX.Element> = {
    global: () => {
      if (activeCategory() === "global-debrid") return <DebridSettingsPage />;
      return <GlobalSettingsPage settingsPart={activeCategory() as GlobalSettingsPart} />;
    },
    torrent: () => <DownloadConfigurationPage settingsPart={activeCategory() as DownloadSettingsPart} />,
  };

  return (
    <div class="mx-auto min-h-full w-full max-w-5xl rounded-2xl border border-secondary-20/45 bg-popup-background p-4 shadow-sm sm:p-6 md:p-7">
      {contentMap[activeGroup()]?.() ?? <p class="text-text">Invalid settings section</p>}
    </div>
  );
}

function SettingsSidebar(): JSX.Element {
  const { activeCategory, setActiveCategory, setActiveGroup } = useSettingsContext();

  function activate(category: SettingsPart) {
    setActiveGroup(category.startsWith("global") ? "global" : "torrent");
    setActiveCategory(category);
  }

  return (
    <aside class="flex min-h-0 flex-col border-b border-secondary-20/45 bg-popup-background md:overflow-y-auto md:border-b-0 md:border-r">
      <header class="border-b border-secondary-20/40 px-5 py-5">
        <p class="text-[10px] font-semibold uppercase tracking-[0.16em] text-accent">Preferences</p>
        <h1 class="mt-1 font-titles text-xl font-semibold text-text">Settings</h1>
        <p class="mt-1 text-sm text-muted">Configure the launcher</p>
      </header>

      <nav aria-label="Settings sections" class="grid grid-cols-2 gap-3 p-3 sm:grid-cols-3 md:block md:space-y-5 md:p-4">
        <SettingsGroup title="Application">
          <SidebarLink id="settings-display" label="App settings" icon={Monitor} active={activeCategory() === "global-display"} onClick={() => activate("global-display")} />
          <SidebarLink id="settings-dns" label="DNS settings" icon={Network} active={activeCategory() === "global-dns"} onClick={() => activate("global-dns")} />
          <SidebarLink id="settings-install" label="Install settings" icon={HardDriveDownload} active={activeCategory() === "global-install"} onClick={() => activate("global-install")} />
          <SidebarLink id="settings-cache" label="Cache & logs" icon={Archive} active={activeCategory() === "global-cache"} onClick={() => activate("global-cache")} />
          <SidebarLink id="settings-appinfo" label="App info" icon={Info} active={activeCategory() === "global-appinfo"} onClick={() => activate("global-appinfo")} />
        </SettingsGroup>

        <SettingsGroup title="Downloads">
          <SidebarLink id="settings-general" label="General" icon={Settings} active={activeCategory() === "general"} onClick={() => activate("general")} />
          <SidebarLink id="settings-limits" label="Transfer limits" icon={Gauge} active={activeCategory() === "limits"} onClick={() => activate("limits")} />
          <SidebarLink id="settings-network" label="Network" icon={Globe} active={activeCategory() === "network"} onClick={() => activate("network")} />
          <SidebarLink id="settings-debrid" label="Debrid services" icon={Zap} active={activeCategory() === "global-debrid"} onClick={() => activate("global-debrid")} />
          <SidebarLink id="settings-bittorrent" label="BitTorrent" icon={Magnet} active={activeCategory() === "bittorrent"} onClick={() => activate("bittorrent")} />
          <SidebarLink id="settings-rpc" label="Aria2 RPC" icon={Cpu} active={activeCategory() === "rpc"} onClick={() => activate("rpc")} />
        </SettingsGroup>
      </nav>
    </aside>
  );
}

function SettingsGroup(props: { title: string; children: JSX.Element }) {
  return (
    <section class="min-w-0">
      <h2 class="mb-2 px-2 text-[0.68rem] font-semibold uppercase tracking-wider text-muted">{props.title}</h2>
      <ul class="space-y-1">{props.children}</ul>
    </section>
  );
}

function SidebarLink(props: {
  id: string;
  label: string;
  icon: (props: { size: number; class?: string }) => JSX.Element;
  active: boolean;
  onClick: () => void;
}) {
  const Icon = props.icon;
  return (
    <li>
      <button
        id={props.id}
        type="button"
        aria-current={props.active ? "page" : undefined}
        onClick={props.onClick}
        class={`flex min-h-9 w-full items-center gap-2.5 rounded-md px-2.5 text-left text-sm transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent ${props.active ? "bg-accent/15 font-medium text-text" : "text-muted hover:bg-secondary-20/60 hover:text-text"}`}
      >
        <Icon size={16} class="shrink-0 opacity-80" />
        <span class="truncate">{props.label}</span>
      </button>
    </li>
  );
}

export default SettingsFull;
