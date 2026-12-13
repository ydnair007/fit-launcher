import Checkbox from "../../../../../../components/UI/Checkbox/Checkbox";
import { SettingsCheckboxLabelProps } from "../../../../../../types/settings/ui";
import TitleLabel from "../TitleLabel/TitleLabel";

export default function LabelCheckboxSettings(props: SettingsCheckboxLabelProps) {
    return (
        <li class="flex w-full min-w-0 flex-col items-start gap-3 rounded-lg border border-secondary-20 bg-background px-4 py-3 transition-colors hover:border-secondary-30 sm:flex-row sm:items-center sm:justify-between">
            <TitleLabel text={props.text} typeText={props.typeText} />
            <Checkbox ariaLabel={props.text} checked={props.checked} action={props.action} />
        </li>
    );
}
