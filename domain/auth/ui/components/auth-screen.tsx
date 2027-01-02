import type { ReactNode } from "react"
import { Wallet } from "lucide-react"
import { FieldDescription } from "@/components/ui/field"

interface AuthScreenProps {
  title: string
  /** Frase sob o título; um link direto nela já sai sublinhado pelo `FieldDescription`. */
  description: ReactNode
  children: ReactNode
}

/** Um passo das telas de acesso, na anatomia do `login-05`: marca, título e frase centralizados, depois o conteúdo. */
export function AuthScreen({ title, description, children }: AuthScreenProps) {
  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-col items-center gap-2 text-center">
        <div className="flex size-8 items-center justify-center rounded-md">
          <Wallet className="size-6" aria-hidden />
        </div>
        <span className="sr-only">FinanceTracker</span>
        <h1 className="text-xl font-bold">{title}</h1>
        <FieldDescription className="max-w-full text-center wrap-break-word">{description}</FieldDescription>
      </div>
      {children}
    </div>
  )
}
