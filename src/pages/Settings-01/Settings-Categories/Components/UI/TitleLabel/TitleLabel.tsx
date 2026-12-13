export default function TitleLabel(props: {
    text: string;
    typeText?: string;
    class?: string;
}) {
    return (
        <span class={`flex min-w-0 flex-1 flex-col gap-1 text-sm font-medium text-text ${props.class ?? ""}`}>
            <span>{props.text}</span>
            {props.typeText && <span class="text-xs font-normal leading-relaxed text-muted">{props.typeText}</span>}
        </span>
    )
}
