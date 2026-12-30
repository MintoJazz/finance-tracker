import type { ReactNode } from "react";
import { ScrollArea } from "@base-ui/react/scroll-area";
import { CardFooter } from "@/components/ui/card";

/** Corpo do painel: a barra de rolagem fica por cima do conteúdo, sem tirar largura dele. */
export function PanelBody({ children }: { children: ReactNode }) {
    return (
        <ScrollArea.Root className="relative flex min-h-0 flex-1 flex-col">
            <ScrollArea.Viewport className="min-h-0 flex-1 overscroll-contain outline-none focus-visible:ring-3 focus-visible:ring-ring/50 focus-visible:ring-inset">
                {children}
            </ScrollArea.Viewport>
            <ScrollArea.Scrollbar className="flex w-2 touch-none p-0.5 select-none">
                <ScrollArea.Thumb className="w-full rounded-full bg-muted-foreground/40" />
            </ScrollArea.Scrollbar>
        </ScrollArea.Root>
    );
}

/** Conteúdo de uma aba: o corpo rola e o rodapé fica fixo, com a mesma altura em todas. */
export function PanelSection({ children, footer }: { children: ReactNode; footer: ReactNode }) {
    return (
        <>
            <PanelBody>{children}</PanelBody>
            {/* O realce do rodapé do cartão é para quando ele é um link; aqui quem reage é o que está dentro. */}
            <CardFooter className="h-12 shrink-0 justify-between px-4 py-0 hover:bg-muted/20 hover:text-muted-foreground">
                {footer}
            </CardFooter>
        </>
    );
}
