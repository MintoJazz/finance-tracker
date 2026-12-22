import * as React from "react"
import { DatePicker } from "@/components/form"
import { Input } from "@/components/ui/input"
import type { WizardStep } from "@/components/wizard"
import { SignupProfileStepSchema, type SignupInput } from "@/features/signup/schemas/signup.schema"
import { fromDateString, toDateString } from "@/lib/civil-date"

export const profileStep: WizardStep<SignupInput> = {
  id: "profile",
  title: "Dados Pessoais",
  description: "Identificação e informações de contato",
  schema: SignupProfileStepSchema,
  fields: [
    {
      name: "name",
      label: "Nome Completo",
      children: <Input placeholder="João da Silva" autoComplete="name" />,
    },
    {
      name: "documentNumber",
      label: "CPF / Documento",
      children: <Input placeholder="000.000.000-00" />,
    },
    {
      name: "birthDate",
      label: "Data de Nascimento",
      // A data de nascimento trafega como data civil "YYYY-MM-DD" (DIR-ARQ-002).
      children: (_ctx, field) => (
        <DatePicker
          value={fromDateString(field.value as string | null | undefined)}
          onChange={(date) => field.onChange(toDateString(date))}
          onBlur={field.onBlur}
        />
      ),
    },
    {
      name: "phone",
      label: "Telefone / WhatsApp",
      description: "Opcional",
      children: <Input type="tel" placeholder="(00) 00000-0000" autoComplete="tel" />,
    },
  ],
}
