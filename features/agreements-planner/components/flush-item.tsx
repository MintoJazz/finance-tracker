import type { ComponentProps } from "react";
import { Item, ItemTitle } from "@/components/ui/item";
import { cn } from "@/lib/utils";

/**
 * `Item` de ponta a ponta, para listas com divisória: sem a borda e os cantos do item solto.
 * A margem lateral é a do lugar (`--row-px`): a do cartão, no painel, ou a da gaveta, que é a padrão.
 */
export function FlushItem({ className, ...props }: ComponentProps<typeof Item>) {
    return (
        <Item
            size="xs"
            className={cn("flex-nowrap rounded-none border-0 px-(--row-px,0.75rem) focus-visible:ring-inset", className)}
            {...props}
        />
    );
}

/** Nome em uma linha só, cortado com reticências: o `ItemTitle` é flexível e quebraria em duas. */
export function FlushItemTitle({ className, ...props }: ComponentProps<typeof ItemTitle>) {
    return <ItemTitle className={cn("block w-full truncate", className)} {...props} />;
}
