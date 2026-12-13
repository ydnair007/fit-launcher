import { Accessor, For, JSX, Match, Show, Switch } from "solid-js"
import { DownloadedGame } from "../../../bindings";
import { extractMainTitle } from "../../../helpers/format";
import Button from "../../../components/UI/Button/Button";
import { Globe, Magnet, Play, Zap } from "lucide-solid";
import { useNavigate } from "@solidjs/router";
import { DownloadType } from "../../../types/popup";
import createDownloadPopup from "../../../Pop-Ups/Download-PopUp/Download-PopUp";
import { MetadataRow } from "./MetadataRow";
import { GameDetails } from "../../../types/game";
import createBasicChoicePopup from "../../../Pop-Ups/Basic-Choice-PopUp/Basic-Choice-PopUp";
import { LibraryApi } from "../../../api/library/api";
import { showError } from "../../../helpers/error";
import { InfoContainer } from "../components/InfoContainer";


export type SidebarSectionProps = {
    gameDetails: Accessor<GameDetails>;
    game: Accessor<DownloadedGame | null | undefined>;
    hasDebridCached: Accessor<boolean>;
}

export const SidebarSection = (props: SidebarSectionProps) => {
    const navigate = useNavigate();
    const api = new LibraryApi();

    const handleDownloadPopup = (downloadType: DownloadType) => {
        const g = props.game();
        if (!g) return;

        createDownloadPopup({
            infoTitle: "Download Game",
            infoMessage: `Do you want to download ${g.title}`,
            downloadedGame: g,
            //todo: add in config settings
            folderExclusion: false,
            gameDetails: props.gameDetails(),
            downloadType,
            onFinish: () => navigate("/downloads-page")
        });
    };

    const handleStartGame = (path: string) => {
        createBasicChoicePopup({
            infoTitle: "Launch Game",
            infoMessage: "Do you want to launch the game now?",
            action: async () => {
                try {
                    await api.runExecutable(path);
                } catch (err) {
                    await showError(err, "Error");
                }
            },
        });
    };

    return (
        <InfoContainer class="flex flex-col justify-between gap-5">
            {/* Title */}
            <div class="flex flex-col gap-6">
                <div>
                    <h1 class="mb-2 font-titles text-2xl font-semibold leading-tight text-text">
                        {extractMainTitle(props.game()!.title)}
                    </h1>
                    <p class="line-clamp-3 text-sm leading-relaxed text-muted">
                        {props.game()?.description?.slice(0, 150) || props.game()!.title}...
                    </p>
                </div>
                {/* Tags */}
                <div class="flex flex-wrap gap-2">
                    <For each={props.gameDetails().tags.split(",").map(tag => tag.trim()).filter(Boolean)}>
                        {(tag) => (
                            <span
                                class="rounded-full border border-secondary-20/60 bg-secondary-20/20 px-3 py-1 text-xs font-medium text-muted"
                            >
                                {tag}
                            </span>
                        )}
                    </For>
                </div>

                {/* Metadata */}
                <div class="flex flex-col gap-1 rounded-lg border border-secondary-20/50 bg-background/60 p-4 text-sm">
                    <MetadataRow label="Download Size" value={props.gameDetails().repackSize} valueClass="text-accent font-mono" />
                    <MetadataRow label="Original Size" value={props.gameDetails().originalSize} valueClass="text-primary font-mono" />
                    <MetadataRow label="Publisher" value={props.gameDetails().companies} />
                    <MetadataRow label="Languages" value={props.gameDetails().language} last />
                </div>
            </div>



            {/* Download Actions */}
            <Switch>
                {/* If the game is not installed */}
                <Match when={props.game()?.executable_info.executable_path === "" || props.game()?.executable_info.executable_path === undefined}>
                    <div class="flex flex-col gap-3">
                        {/* Torrent Download */}
                        <Button
                            icon={<Magnet class="w-4 h-4" />}
                            label="Torrent Download"
                            onClick={() => handleDownloadPopup("bittorrent")}
                            class="w-full justify-center border border-secondary-20 bg-secondary-20/40 py-3 text-sm font-semibold transition-colors hover:bg-secondary-20"
                            variant="bordered"
                        />

                        {/* Direct Download with optional Fast badge */}
                        <div class="relative w-full">
                            <Show when={props.hasDebridCached()}>
                                <div class="absolute -right-1 -top-2 z-10 flex items-center gap-1 rounded-full border border-background bg-emerald-600 px-2 py-1 text-[10px] font-semibold uppercase tracking-wide text-white">
                                    <Zap class="w-3 h-3" /> Fast
                                </div>
                            </Show>
                            <Button
                                icon={<Globe class="w-4 h-4" />}
                                label="Direct Download"
                                onClick={() => handleDownloadPopup("direct_download")}
                                class="w-full justify-center border border-secondary-20 bg-secondary-20/40 py-3 text-sm font-semibold transition-colors hover:bg-secondary-20"
                                variant="bordered"
                            />
                        </div>
                    </div>
                </Match>

                <Match when={props.game()?.executable_info.executable_path !== undefined && props.game()?.executable_info.executable_path !== ""}>
                    <Button
                        icon={<Play class="w-4 h-4" />}
                        label="Play Now"
                        onClick={() => handleStartGame(props.game()!.executable_info.executable_path)}
                        class="w-full"
                        variant="solid"
                    />
                </Match>

            </Switch>
        </InfoContainer>
    )

}

export const SidebarCard = (props: { title: string; children: JSX.Element }) => (
    <InfoContainer>
        <div class="flex items-center gap-2 mb-4 pb-3 border-b border-secondary-20/30">
            <div class="w-2 h-2 rounded-full bg-accent"></div>
            <h3 class="text-sm font-semibold uppercase tracking-wider text-text">{props.title}</h3>
        </div>
        {props.children}
    </InfoContainer>
);
