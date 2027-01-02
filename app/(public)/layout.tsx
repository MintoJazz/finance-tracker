import type { ReactNode } from "react"

/** Telas de acesso: uma coluna no centro da janela (bloco `login-05` do shadcn). */
export default function PublicLayout({ children }: { children: ReactNode }) {
    return (
        <div className="flex min-h-svh flex-col items-center justify-center gap-6 bg-background p-6 md:p-10">
            <main className="w-full max-w-sm">{children}</main>
        </div>
    )
}
