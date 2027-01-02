"use client"

import type { UseFormReturn } from "react-hook-form"
import { DataForm } from "@/components/form"
import { FieldError } from "@/components/ui/field"
import { Input } from "@/components/ui/input"
import { PASSWORD_MIN_LENGTH } from "@/domain/auth/models/password.schema"
import { PasswordInput } from "@/domain/auth/ui/components/password-input"
import type { SignupInput } from "@/features/signup/schemas/signup.schema"
import type { FormField } from "@/types/form.types"

const signupFields: FormField<SignupInput>[] = [
  {
    name: "name",
    label: "Nome",
    children: <Input placeholder="Como quer ser chamado" autoComplete="name" autoCapitalize="words" disableAutofill={false} />,
  },
  {
    name: "email",
    label: "E-mail",
    children: <Input type="email" placeholder="voce@email.com" autoComplete="username" autoCapitalize="none" disableAutofill={false} />,
  },
  {
    name: "password",
    label: "Senha",
    description: `Pelo menos ${PASSWORD_MIN_LENGTH} caracteres.`,
    children: <PasswordInput autoComplete="new-password" />,
  },
]

interface SignupFormProps {
  form: UseFormReturn<SignupInput>
  error: string | null
  onSubmit: (data: SignupInput) => Promise<void>
}

export function SignupForm({ form, error, onSubmit }: SignupFormProps) {
  return (
    <DataForm id="signup-form" form={form} fields={signupFields} onSubmit={onSubmit} submitText="Continuar">
      <FieldError className="text-center">{error}</FieldError>
    </DataForm>
  )
}
