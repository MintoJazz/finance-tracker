"use client"

import Link from "next/link"
import type { ReactNode } from "react"
import { useFormState, type UseFormReturn } from "react-hook-form"
import { DataForm } from "@/components/form"
import { FieldError } from "@/components/ui/field"
import { Input } from "@/components/ui/input"
import { AuthFormFooter } from "@/domain/auth/ui/components/auth-form-footer"
import { PasswordInput } from "@/domain/auth/ui/components/password-input"
import type { LoginInput } from "@/features/login/schemas/login.schema"
import type { FormField } from "@/types/form.types"

const loginFields: FormField<LoginInput>[] = [
    {
        name: "email",
        label: "E-mail",
        children: <Input type="email" placeholder="voce@email.com" autoComplete="username" autoCapitalize="none" disableAutofill={false} />,
    },
    {
        name: "password",
        label: "Senha",
        description: <Link href="/reset-password">Esqueci a senha</Link>,
        children: <PasswordInput autoComplete="current-password" />,
    },
]

interface LoginFormProps {
    form: UseFormReturn<LoginInput>
    error: ReactNode
    blocked: boolean
    onSubmit: (data: LoginInput) => Promise<void>
}

export function LoginForm({ form, error, blocked, onSubmit }: LoginFormProps) {
    const { isSubmitting } = useFormState({ control: form.control })

    return (
        <DataForm
            id="login-form"
            form={form}
            fields={loginFields}
            onSubmit={onSubmit}
            footer={<AuthFormFooter submitText="Entrar" isSubmitting={isSubmitting} disabled={blocked} />}
        >
            <FieldError className="text-center">{error}</FieldError>
        </DataForm>
    )
}
