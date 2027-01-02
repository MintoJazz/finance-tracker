"use client"

import { zodResolver } from "@hookform/resolvers/zod"
import { useForm } from "react-hook-form"
import { ControlledField, Form } from "@/components/form"
import { Button } from "@/components/ui/button"
import { FieldDescription, FieldError } from "@/components/ui/field"
import { formatCountdown } from "@/domain/auth/core/wait-time"
import { CodeFormSchema, type CodeFormInput } from "@/domain/auth/models/challenge.schema"
import { AuthFormFooter } from "@/domain/auth/ui/components/auth-form-footer"
import { CodeInput } from "@/domain/auth/ui/components/code-input"
import { useSecondsUntil } from "@/domain/auth/ui/use-seconds-until"
import type { CodeSlice } from "./types"

interface CodeStepProps {
  code: CodeSlice
  submitText: string
  onBack: () => void
}

/** Digitar o código recebido por e-mail, com reenvio depois da espera. */
export function CodeStep({ code, submitText, onBack }: CodeStepProps) {
  const wait = useSecondsUntil(code.resendAt)
  const form = useForm<CodeFormInput>({ resolver: zodResolver(CodeFormSchema), defaultValues: { code: "" } })

  const handleResend = () => {
    form.reset()
    void code.onResend()
  }

  return (
    <Form
      id="code-form"
      form={form}
      onSubmit={(data) => code.onSubmit(data.code)}
      footer={<AuthFormFooter submitText={submitText} isSubmitting={code.isVerifying} disabled={code.isResending} onBack={onBack} />}
    >
      <ControlledField name="code">
        <CodeInput autoFocus disabled={code.isVerifying} />
      </ControlledField>
      <FieldError className="text-center">{code.error}</FieldError>
      <FieldDescription className="flex h-8 items-center justify-center gap-1">
        Não chegou?
        {wait > 0 ? (
          <span className="tabular-nums">Reenviar em {formatCountdown(wait)}</span>
        ) : (
          <Button type="button" variant="link" className="px-1" onClick={handleResend} disabled={code.isResending || code.isVerifying}>
            {code.isResending ? "Enviando..." : "Reenviar código"}
          </Button>
        )}
      </FieldDescription>
    </Form>
  )
}
