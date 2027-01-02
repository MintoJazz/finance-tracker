/** A fatia do passo do código, montada por `useAuthCode`. */
export interface CodeSlice {
  email: string
  /** Quando o reenvio libera (epoch em ms). */
  resendAt: number | null
  error: string | null
  isVerifying: boolean
  isResending: boolean
  onSubmit: (code: string) => Promise<void>
  onResend: () => Promise<void>
}
