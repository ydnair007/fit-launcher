export const MetadataRow = (props: { label: string; value: string; valueClass?: string; last?: boolean }) => (
    <div class={`flex items-baseline justify-between gap-4 py-2 ${props.last ? "" : "border-b border-secondary-20/30"}`}>
        <span class="shrink-0 text-xs font-medium text-muted">{props.label}</span>
        <span class={`max-w-50 truncate text-right ${props.valueClass || "text-text"}`} title={props.value}>
            {props.value}
        </span>
    </div>
);
