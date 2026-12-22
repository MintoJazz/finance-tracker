import { Sparkles } from "lucide-react"

export function AvatarStepHeader() {
  return (
    <div className="flex flex-col items-center gap-2 text-center">
      <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-primary/10 text-primary text-xs font-semibold">
        <Sparkles className="size-3.5" />
        <span>Conta criada com sucesso!</span>
      </div>
      <h1 className="text-xl font-bold tracking-tight text-foreground">Personalize seu Perfil</h1>
      <p className="text-xs text-muted-foreground max-w-xs leading-relaxed">
        Adicione uma foto para ser facilmente identificado por outros membros no seu espaço.
      </p>
    </div>
  )
}
