import { ArrowRight, CheckCircle2, Loader2 } from "lucide-react"
import { Button } from "@/components/ui/button"

interface AvatarStepActionsProps {
  canSave: boolean
  isLoading: boolean
  onSave: () => void
  onSkip: () => void
}

export function AvatarStepActions({ canSave, isLoading, onSave, onSkip }: AvatarStepActionsProps) {
  return (
    <div className="w-full flex flex-col gap-2 pt-2 border-t border-border">
      <Button type="button" onClick={onSave} disabled={!canSave || isLoading} className="w-full gap-2 h-10 font-medium">
        {isLoading ? (
          <>
            <Loader2 className="size-4 animate-spin" />
            <span>Enviando foto...</span>
          </>
        ) : (
          <>
            <span>Salvar e Continuar</span>
            <CheckCircle2 className="size-4" />
          </>
        )}
      </Button>

      <Button
        type="button"
        variant="ghost"
        onClick={onSkip}
        disabled={isLoading}
        className="w-full text-xs text-muted-foreground hover:text-foreground gap-1.5 h-9"
      >
        <span>Pular por enquanto</span>
        <ArrowRight className="size-3.5" />
      </Button>
    </div>
  )
}
