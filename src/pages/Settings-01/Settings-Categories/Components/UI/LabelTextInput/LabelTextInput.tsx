import TextInput from "../../../../../../components/UI/TextInput/TextInput";
import { SettingsTextInputLabelProps } from "../../../../../../types/settings/ui";
import TitleLabel from "../TitleLabel/TitleLabel";

export default function LabelTextInputSettings(props: SettingsTextInputLabelProps) {
    return (
        <li class="flex w-full min-w-0 flex-col items-start gap-3 rounded-lg border border-secondary-20 bg-background px-4 py-3 transition-colors hover:border-secondary-30 sm:flex-row sm:items-center sm:justify-between">
            <TitleLabel text={props.text} typeText={props.typeText} />
            <div class="w-full min-w-0 sm:max-w-sm"><TextInput value={props.value} disabled={props.disabled} /></div>
        </li>
    )
}
