import Button from "../../../../../../components/UI/Button/Button";
import { SettingsButtonLabelProps } from "../../../../../../types/settings/ui";
import TitleLabel from "../TitleLabel/TitleLabel";

export default function LabelButtonSettings(props: SettingsButtonLabelProps) {
    return (
        <li class="flex w-full min-w-0 flex-col items-start gap-3 rounded-lg border border-secondary-20 bg-background px-4 py-3 transition-colors hover:border-secondary-30 sm:flex-row sm:items-center sm:justify-between">
            <TitleLabel text={props.text} typeText={props.typeText} />
            <Button
                class="z-40"
                label={props.buttonLabel}
                onClick={async (e: MouseEvent) => {
                    await props.action?.(e);
                }}
                variant="bordered"
                disabled={props.disabled}
            />

        </li>
    );
}
