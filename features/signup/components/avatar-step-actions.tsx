import { Loader2 } from "lucide-react"
import { Button } from "@/components/ui/button"

interface AvatarStepActionsProps {
  hasPhoto: boolean
  isLoading: boolean
  onSave: () => void
  onSkip: () => void
}

/** Sem foto, o botão principal segue em frente; com foto, salva antes. */
export function AvatarStepActions({ hasPhoto, isLoading, onSave, onSkip }: AvatarStepActionsProps) {
  if (!hasPhoto) {
    return (
      <Button type="button" size="lg" className="w-full" onClick={onSkip}>
        Ir para o planner
      </Button>
    )
  }

  return (
    <div className="flex w-full flex-col gap-2">
      <Button type="button" size="lg" className="w-full" onClick={onSave} disabled={isLoading} aria-busy={isLoading}>
        {isLoading && <Loader2 className="size-4 animate-spin" aria-hidden />}
        {isLoading ? "Enviando foto…" : "Salvar foto e continuar"}
      </Button>
      <Button type="button" size="lg" variant="ghost" className="w-full text-muted-foreground" onClick={onSkip} disabled={isLoading}>
        Continuar sem foto
      </Button>
    </div>
  )
}
