"use client"

import type { UseFormReturn } from "react-hook-form"
import { DataForm } from "@/components/form"
import { FieldError } from "@/components/ui/field"
import { Input } from "@/components/ui/input"
import type { RequestResetInput } from "@/features/reset-password/schemas/reset-password.schema"
import type { FormField } from "@/types/form.types"

const requestResetFields: FormField<RequestResetInput>[] = [
    {
        name: "email",
        label: "E-mail",
        description: "Enviamos um código para o e-mail da sua conta.",
        children: <Input type="email" placeholder="voce@email.com" autoComplete="username" autoCapitalize="none" disableAutofill={false} />,
    },
]

interface RequestResetFormProps {
    form: UseFormReturn<RequestResetInput>
    error: string | null
    onSubmit: (data: RequestResetInput) => Promise<void>
}

export function RequestResetForm({ form, error, onSubmit }: RequestResetFormProps) {
    return (
        <DataForm id="request-reset-form" form={form} fields={requestResetFields} onSubmit={onSubmit} submitText="Enviar código">
            <FieldError className="text-center">{error}</FieldError>
        </DataForm>
    )
}
