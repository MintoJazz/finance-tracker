"use client"

import * as React from "react"
import { Button } from "@/components/ui/button"
import { formatCountdown } from "@/domain/auth/core/wait-time"
import { AuthAlert } from "@/domain/auth/ui/components/auth-alert"
import { AuthSubmit } from "@/domain/auth/ui/components/auth-submit"
import { CodeInput } from "@/domain/auth/ui/components/code-input"
import { useSecondsUntil } from "@/domain/auth/ui/use-seconds-until"
import type { CodeSlice } from "./types"

interface CodeStepProps {
  code: CodeSlice
  submitText: string
}

/** Digitar o código recebido por e-mail, com reenvio depois da espera. */
export function CodeStep({ code, submitText }: CodeStepProps) {
  const [value, setValue] = React.useState("")
  const wait = useSecondsUntil(code.resendAt)

  const handleSubmit = (event: React.FormEvent) => {
    event.preventDefault()
    void code.onSubmit(value)
  }

  const handleResend = () => {
    setValue("")
    void code.onResend()
  }

  return (
    <form onSubmit={handleSubmit} className="flex flex-col gap-5">
      {code.error && <AuthAlert title={code.error} />}
      <CodeInput value={value} onChange={setValue} invalid={Boolean(code.error)} disabled={code.isVerifying} />
      <AuthSubmit isSubmitting={code.isVerifying} disabled={value.length < 6}>
        {submitText}
      </AuthSubmit>
      <p className="flex h-8 items-center justify-center gap-1 text-sm text-muted-foreground">
        Não chegou?
        {wait > 0 ? (
          <span className="tabular-nums">Reenviar em {formatCountdown(wait)}</span>
        ) : (
          <Button type="button" variant="link" className="px-1" onClick={handleResend} disabled={code.isResending || code.isVerifying}>
            {code.isResending ? "Enviando…" : "Reenviar código"}
          </Button>
        )}
      </p>
    </form>
  )
}
