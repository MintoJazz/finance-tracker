import type { ReactNode } from "react"
import { Wallet } from "lucide-react"

/**
 * Telas de acesso. No celular o conteúdo começa no topo e sem moldura, para o botão continuar visível
 * com o teclado aberto; no computador é um cartão no centro da janela.
 */
export default function PublicLayout({ children }: { children: ReactNode }) {
    return (
        <div className="flex min-h-svh flex-col bg-background px-5 pt-[max(1rem,env(safe-area-inset-top))] pb-[max(1.5rem,env(safe-area-inset-bottom))] md:items-center md:justify-center md:gap-5 md:bg-muted/50 md:p-10">
            <div className="hidden items-center gap-2.5 font-semibold md:flex">
                <span className="flex size-8 items-center justify-center rounded-lg bg-primary text-primary-foreground">
                    <Wallet className="size-4" aria-hidden />
                </span>
                FinanceTracker
            </div>
            <main className="w-full md:max-w-sm md:rounded-xl md:border md:bg-card md:p-7">{children}</main>
        </div>
    )
}
