import Button from "../../../../../../components/UI/Button/Button";
import Dropdown from "../../../../../../components/UI/Dropdown/Dropdown";

import { SettingsDropdownLabelProps } from "../../../../../../types/settings/ui";
import TitleLabel from "../TitleLabel/TitleLabel";

export default function LabelDropdownSettings(props: SettingsDropdownLabelProps) {
    return (
        <li class="flex w-full min-w-0 flex-col items-start gap-3 rounded-lg border border-secondary-20 bg-background px-4 py-3 transition-colors hover:border-secondary-30 sm:flex-row sm:items-center sm:justify-between">
            <TitleLabel text={props.text} typeText={props.typeText} />
            <div class="flex w-full min-w-0 gap-2 sm:w-auto">
                <Dropdown
                    {...props}
                />
                <Button class="h-min w-fit px-2" label="+" onClick={(e) => props.action?.(e)} variant={props.variants} disabled={props.disabled} />
            </div>
        </li>
    );
}
