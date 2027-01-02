import { Loader2 } from "lucide-react"
import { Button } from "@/components/ui/button"

interface AuthFormFooterProps {
  submitText: string
  isSubmitting: boolean
  disabled?: boolean
  onBack?: () => void
}

/** Rodapé dos formulários de acesso que têm volta ou bloqueio; os outros usam o botão padrão do `Form`. */
export function AuthFormFooter({ submitText, isSubmitting, disabled = false, onBack }: AuthFormFooterProps) {
  return (
    <div className="flex flex-col gap-2">
      <Button type="submit" disabled={disabled || isSubmitting} aria-busy={isSubmitting}>
        {isSubmitting && <Loader2 className="animate-spin" data-icon="inline-start" aria-hidden />}
        {submitText}
      </Button>
      {onBack && (
        <Button type="button" variant="outline" onClick={onBack} disabled={isSubmitting}>
          Voltar
        </Button>
      )}
    </div>
  )
}
