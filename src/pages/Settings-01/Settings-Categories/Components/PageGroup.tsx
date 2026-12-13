import { PageGroupProps } from "../../../../types/settings/ui";

function PageGroup(props: PageGroupProps) {
    return (
        <section class="flex h-full w-full min-w-0 flex-col gap-5">
            <h2 class="border-b border-secondary-20 pb-3 font-titles text-xl font-semibold tracking-tight text-text">{props.title}</h2>
            <ul class="flex min-w-0 flex-col gap-2.5">
                {props.children}
            </ul>
        </section>
    );
}


export default PageGroup;
