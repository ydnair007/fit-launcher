import RangeSlider from "../../../../../../components/UI/RangeSlider/RangeSlider";
import { SettingsRangeLabelProps } from "../../../../../../types/settings/ui";
import TitleLabel from "../TitleLabel/TitleLabel";

export default function LabelRangeSettings(props: SettingsRangeLabelProps) {
    return (
        <li class="flex min-w-0 flex-col gap-3 rounded-lg border border-secondary-20 bg-background px-4 py-3 transition-colors hover:border-secondary-30">
            <TitleLabel text={props.text} typeText={props.typeText} />
            <RangeSlider
                {...props}
            />
        </li>
    )
}
