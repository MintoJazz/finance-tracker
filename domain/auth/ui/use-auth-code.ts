"use client"

import { useState } from "react"
import { toast } from "@/components/ui/toast"
import type { CodeTicket, VerifyCodeInput } from "@/domain/auth/models/challenge.schema"
import type { Result } from "@/types/result.types"
import { runAuthAction } from "./run-auth-action"
import type { CodeSlice } from "./blocks/code-step/types"

interface UseAuthCodeOptions<T> {
  verify: (input: VerifyCodeInput) => Promise<Result<T>>
  resend: (challengeId: string) => Promise<Result<CodeTicket>>
  onVerified: (data: T) => void
}

interface OpenTicket {
  challengeId: string
  email: string
  resendAt: number
}

/** Passo do código, igual no cadastro e na troca de senha: confirma, reenvia e guarda a recusa. */
export function useAuthCode<T>({ verify, resend, onVerified }: UseAuthCodeOptions<T>) {
  const [ticket, setTicket] = useState<OpenTicket | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [pending, setPending] = useState<"verify" | "resend" | null>(null)

  const open = (next: CodeTicket, email: string) => {
    setTicket({ challengeId: next.challengeId, email, resendAt: Date.now() + next.resendInSeconds * 1000 })
    setError(null)
  }

  const onSubmit = async (code: string) => {
    if (!ticket || pending) return
    setPending("verify")
    const result = await runAuthAction(() => verify({ challengeId: ticket.challengeId, code }))
    setPending(null)
    if (!result.success) return setError(result.error)

    setTicket(null)
    setError(null)
    onVerified(result.data)
  }

  const onResend = async () => {
    if (!ticket || pending) return
    setPending("resend")
    const result = await runAuthAction(() => resend(ticket.challengeId))
    setPending(null)
    if (!result.success) return setError(result.error)

    open(result.data, ticket.email)
    toast.add({ type: "success", title: "Pedimos um novo código", description: "O anterior não vale mais." })
  }

  const slice: CodeSlice = {
    email: ticket?.email ?? "",
    resendAt: ticket?.resendAt ?? null,
    error,
    isVerifying: pending === "verify",
    isResending: pending === "resend",
    onSubmit,
    onResend,
  }
  return { open, openEmail: ticket?.email ?? null, slice }
}
