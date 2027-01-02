"use client"

import { useFormState, type UseFormReturn } from "react-hook-form"
import { DataForm } from "@/components/form"
import { FieldError } from "@/components/ui/field"
import { PASSWORD_MIN_LENGTH } from "@/domain/auth/models/password.schema"
import { AuthFormFooter } from "@/domain/auth/ui/components/auth-form-footer"
import { PasswordInput } from "@/domain/auth/ui/components/password-input"
import type { NewPasswordFormInput } from "@/features/reset-password/schemas/reset-password.schema"
import type { FormField } from "@/types/form.types"

const newPasswordFields: FormField<NewPasswordFormInput>[] = [
    {
        name: "password",
        label: "Nova senha",
        description: `Pelo menos ${PASSWORD_MIN_LENGTH} caracteres.`,
        children: <PasswordInput autoComplete="new-password" />,
    },
]

interface NewPasswordFormProps {
    form: UseFormReturn<NewPasswordFormInput>
    email: string
    error: string | null
    onSubmit: (data: NewPasswordFormInput) => Promise<void>
    onBack: () => void
}

export function NewPasswordForm({ form, email, error, onSubmit, onBack }: NewPasswordFormProps) {
    const { isSubmitting } = useFormState({ control: form.control })

    return (
        <DataForm
            id="new-password-form"
            form={form}
            fields={newPasswordFields}
            onSubmit={onSubmit}
            footer={<AuthFormFooter submitText="Salvar e entrar" isSubmitting={isSubmitting} onBack={onBack} />}
        >
            {/* Só para o gerenciador de senhas saber de qual conta é a senha nova. */}
            <input type="email" autoComplete="username" value={email} readOnly tabIndex={-1} aria-hidden className="sr-only" />
            <FieldError className="text-center">{error}</FieldError>
        </DataForm>
    )
}
