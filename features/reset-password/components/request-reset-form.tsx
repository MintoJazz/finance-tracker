"use client"

import type { UseFormReturn } from "react-hook-form"
import { ControlledField, Form } from "@/components/form"
import { Input } from "@/components/ui/input"
import { AuthSubmit } from "@/domain/auth/ui/components/auth-submit"
import type { RequestResetInput } from "@/features/reset-password/schemas/reset-password.schema"

interface RequestResetFormProps {
    form: UseFormReturn<RequestResetInput>
    onSubmit: (data: RequestResetInput) => Promise<void>
}

export function RequestResetForm({ form, onSubmit }: RequestResetFormProps) {
    return (
        <Form
            id="request-reset-form"
            form={form}
            onSubmit={onSubmit}
            autoComplete="on"
            className="gap-5"
            footer={<AuthSubmit isSubmitting={form.formState.isSubmitting}>Enviar código</AuthSubmit>}
        >
            <ControlledField name="email" label="E-mail">
                <Input type="email" placeholder="voce@email.com" autoComplete="username" autoCapitalize="none" disableAutofill={false} />
            </ControlledField>
        </Form>
    )
}
