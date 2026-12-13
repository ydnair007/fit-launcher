import { Accessor, Show } from "solid-js";
import { DownloadedGame } from "../../../../bindings";

import { DLCSection } from "./DLCSection";
import { InfoContainer } from "../../components/InfoContainer";

type AboutSectionProps = {
    game: Accessor<DownloadedGame | null | undefined>;
    downloadedGame: Accessor<DownloadedGame | null | undefined>
}

export const AboutSection = (props: AboutSectionProps) => {
    return (
        <div class="space-y-6 flex-row">
            <InfoContainer>
                <div class="mb-4 flex items-center gap-2 border-b border-secondary-20/50 pb-3">
                    <h2 class="font-titles text-lg font-semibold text-text">About this game</h2>
                </div>
                <div class="space-y-4 whitespace-pre-wrap text-sm leading-relaxed text-muted">
                    {props.game()?.description}
                </div>
            </InfoContainer>

            <div class="flex flex-col gap-6">
                <Show when={props.game()?.included_dlcs}>
                    <DLCSection game={props.game} />
                </Show>

            </div>
        </div>
    )
}
