import type { ReactNode } from "react"
import { Loader2 } from "lucide-react"
import { Button } from "@/components/ui/button"

interface AuthSubmitProps {
  isSubmitting: boolean
  disabled?: boolean
  children: ReactNode
}

export function AuthSubmit({ isSubmitting, disabled = false, children }: AuthSubmitProps) {
  return (
    <Button type="submit" size="lg" className="w-full" disabled={disabled || isSubmitting} aria-busy={isSubmitting}>
      {isSubmitting && <Loader2 className="size-4 animate-spin" aria-hidden />}
      {children}
    </Button>
  )
}
