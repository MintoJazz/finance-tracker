import type { ReactNode } from "react"
import { Clock } from "lucide-react"
import { cn } from "@/lib/utils"

interface AuthAlertProps {
  /** `error`: a resposta foi recusada. `wait`: a pessoa precisa esperar. */
  tone?: "error" | "wait"
  title: ReactNode
  children?: ReactNode
}

/** Recusa mostrada dentro da própria tela, acima do teclado do celular. */
export function AuthAlert({ tone = "error", title, children }: AuthAlertProps) {
  return (
    <div
      role="alert"
      className={cn(
        "flex gap-2.5 rounded-lg px-3 py-2.5 text-sm",
        tone === "error" ? "bg-destructive/10 text-destructive" : "bg-muted text-foreground",
      )}
    >
      {tone === "wait" && <Clock className="mt-0.5 size-4 shrink-0" aria-hidden />}
      <div>
        <p className="font-medium">{title}</p>
        {children && <p className="text-muted-foreground">{children}</p>}
      </div>
    </div>
  )
}
