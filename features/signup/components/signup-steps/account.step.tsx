import * as React from "react"
import { Input } from "@/components/ui/input"
import type { WizardStep } from "@/components/wizard"
import { SignupAccountStepSchema, type SignupInput } from "@/features/signup/schemas/signup.schema"

export const accountStep: WizardStep<SignupInput> = {
  id: "account",
  title: "Acesso & Segurança",
  description: "Informe seu e-mail e crie uma senha segura",
  schema: SignupAccountStepSchema,
  fields: [
    {
      name: "email",
      label: "E-mail",
      children: <Input type="email" placeholder="seu@email.com" autoComplete="email" />,
    },
    {
      name: "password",
      label: "Senha",
      children: <Input type="password" placeholder="••••••••" autoComplete="new-password" />,
    },
    {
      name: "confirmPassword",
      label: "Confirmar Senha",
      children: <Input type="password" placeholder="••••••••" autoComplete="new-password" />,
    },
  ],
}
