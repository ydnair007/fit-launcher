import PathInput from "../../../../../../components/UI/PathInput/PathInput";
import { SettingsPathInputLabelProps } from "../../../../../../types/settings/ui";
import TitleLabel from "../TitleLabel/TitleLabel";

export default function LabelPathInputSettings(props: SettingsPathInputLabelProps) {
    return (
        <li class="flex w-full min-w-0 flex-col items-start gap-3 rounded-lg border border-secondary-20 bg-background px-4 py-3 transition-colors hover:border-secondary-30 sm:flex-row sm:items-center sm:justify-between">
            <TitleLabel text={props.text} typeText={props.typeText} />
            <div class="w-full min-w-0 sm:max-w-sm"><PathInput {...props} /></div>
        </li>
    );
}
