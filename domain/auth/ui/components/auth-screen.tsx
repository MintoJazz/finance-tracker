import type { ReactNode } from "react"
import Link from "next/link"
import { ChevronLeft, Wallet } from "lucide-react"
import { Button, buttonVariants } from "@/components/ui/button"
import { cn } from "@/lib/utils"

interface AuthScreenProps {
  title: string
  description?: ReactNode
  /** Volta para outra rota (`string`) ou para o passo anterior (função). Sem ele, o celular mostra a marca. */
  back?: string | (() => void)
  /** Passo sem volta e sem marca (ex.: conta já criada). */
  bare?: boolean
  children: ReactNode
}

/** Moldura de um passo das telas de acesso: voltar ou marca no topo, título, descrição e conteúdo. */
export function AuthScreen({ title, description, back, bare = false, children }: AuthScreenProps) {
  return (
    <div className="flex flex-col gap-5">
      {!bare && <AuthScreenTop back={back} />}
      <div className="flex flex-col gap-1">
        <h1 className="text-xl font-semibold tracking-tight">{title}</h1>
        {description && <p className="text-sm text-muted-foreground wrap-break-word">{description}</p>}
      </div>
      {children}
    </div>
  )
}

const BACK_CLASS = "-ml-2"

function AuthScreenTop({ back }: Pick<AuthScreenProps, "back">) {
  if (typeof back === "string") {
    return (
      <Link href={back} aria-label="Voltar" className={cn(buttonVariants({ variant: "ghost", size: "icon-lg" }), BACK_CLASS)}>
        <ChevronLeft className="size-5" />
      </Link>
    )
  }
  if (back) {
    return (
      <Button type="button" variant="ghost" size="icon-lg" aria-label="Voltar" onClick={back} className={BACK_CLASS}>
        <ChevronLeft className="size-5" />
      </Button>
    )
  }
  return (
    <span className="flex size-9 items-center justify-center rounded-lg bg-primary text-primary-foreground md:hidden">
      <Wallet className="size-5" aria-hidden />
      <span className="sr-only">FinanceTracker</span>
    </span>
  )
}
