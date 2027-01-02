"use client"

import type { UseFormReturn } from "react-hook-form"
import { ControlledField, Form } from "@/components/form"
import { PASSWORD_MIN_LENGTH } from "@/domain/auth/models/password.schema"
import { AuthSubmit } from "@/domain/auth/ui/components/auth-submit"
import { PasswordInput } from "@/domain/auth/ui/components/password-input"
import type { NewPasswordFormInput } from "@/features/reset-password/schemas/reset-password.schema"

interface NewPasswordFormProps {
    form: UseFormReturn<NewPasswordFormInput>
    email: string
    onSubmit: (data: NewPasswordFormInput) => Promise<void>
}

export function NewPasswordForm({ form, email, onSubmit }: NewPasswordFormProps) {
    return (
        <Form
            id="new-password-form"
            form={form}
            onSubmit={onSubmit}
            autoComplete="on"
            className="gap-5"
            footer={<AuthSubmit isSubmitting={form.formState.isSubmitting}>Salvar e entrar</AuthSubmit>}
        >
            {/* Só para o gerenciador de senhas saber de qual conta é a senha nova. */}
            <input type="email" autoComplete="username" value={email} readOnly tabIndex={-1} aria-hidden className="sr-only" />
            <ControlledField name="password" label="Nova senha" description={`Pelo menos ${PASSWORD_MIN_LENGTH} caracteres.`}>
                <PasswordInput autoComplete="new-password" />
            </ControlledField>
        </Form>
    )
}
