"use client"

import type { UseFormReturn } from "react-hook-form"
import { ControlledField, Form } from "@/components/form"
import { Input } from "@/components/ui/input"
import { PASSWORD_MIN_LENGTH } from "@/domain/auth/models/password.schema"
import { AuthSubmit } from "@/domain/auth/ui/components/auth-submit"
import { PasswordInput } from "@/domain/auth/ui/components/password-input"
import type { SignupInput } from "@/features/signup/schemas/signup.schema"

interface SignupFormProps {
  form: UseFormReturn<SignupInput>
  onSubmit: (data: SignupInput) => Promise<void>
}

export function SignupForm({ form, onSubmit }: SignupFormProps) {
  return (
    <Form
      id="signup-form"
      form={form}
      onSubmit={onSubmit}
      autoComplete="on"
      className="gap-5"
      contentClassName="gap-3.5"
      footer={<AuthSubmit isSubmitting={form.formState.isSubmitting}>Continuar</AuthSubmit>}
    >
      <ControlledField name="name" label="Nome">
        <Input placeholder="Como quer ser chamado" autoComplete="name" autoCapitalize="words" disableAutofill={false} />
      </ControlledField>
      <ControlledField name="email" label="E-mail">
        <Input type="email" placeholder="voce@email.com" autoComplete="username" autoCapitalize="none" disableAutofill={false} />
      </ControlledField>
      <ControlledField name="password" label="Senha" description={`Pelo menos ${PASSWORD_MIN_LENGTH} caracteres.`}>
        <PasswordInput autoComplete="new-password" />
      </ControlledField>
    </Form>
  )
}
