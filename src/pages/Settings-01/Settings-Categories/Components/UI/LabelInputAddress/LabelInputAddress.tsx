import IpAddressInput from "../../../../../../components/UI/IpAddressInput/IpAddressInput";
import { SettingsInputAddressLabelProps } from "../../../../../../types/settings/ui";
import TitleLabel from "../TitleLabel/TitleLabel";

export default function LabelInputAddress(props: SettingsInputAddressLabelProps) {
    return (
        <li class="flex min-w-0 flex-col gap-3 rounded-lg border border-secondary-20 bg-background px-4 py-3 transition-colors hover:border-secondary-30">
            <TitleLabel text={props.text} typeText={props.typeText} />
            <IpAddressInput
                value={props.value}
                action={props.action}
                disabled={props.disabled}
                isDirty={props.isDirty}
                savePulse={props.savePulse}
            />
        </li>
    );
}
