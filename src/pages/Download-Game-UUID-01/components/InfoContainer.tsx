import { JSX } from "solid-js";

export const InfoContainer = (props: { children: JSX.Element; class?: string }) => {
    return (
        <div
            class={`rounded-2xl border border-secondary-20/45 bg-background/75 p-5 shadow-sm sm:p-6 ${props.class ?? ""}`}
        >
            {props.children}
        </div>
    );
};
