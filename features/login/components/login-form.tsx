"use client"

import Link from "next/link"
import type { UseFormReturn } from "react-hook-form"
import { ControlledField, Form } from "@/components/form"
import { FieldLabel } from "@/components/ui/field"
import { Input } from "@/components/ui/input"
import { AuthSubmit } from "@/domain/auth/ui/components/auth-submit"
import { PasswordInput } from "@/domain/auth/ui/components/password-input"
import type { LoginInput } from "@/features/login/schemas/login.schema"

interface LoginFormProps {
    form: UseFormReturn<LoginInput>
    blocked: boolean
    onSubmit: (data: LoginInput) => Promise<void>
}

export function LoginForm({ form, blocked, onSubmit }: LoginFormProps) {
    return (
        <Form
            id="login-form"
            form={form}
            onSubmit={onSubmit}
            autoComplete="on"
            className="gap-5"
            contentClassName="gap-3.5"
            footer={
                <AuthSubmit isSubmitting={form.formState.isSubmitting} disabled={blocked}>
                    Entrar
                </AuthSubmit>
            }
        >
            <ControlledField name="email" label="E-mail">
                <Input type="email" placeholder="voce@email.com" autoComplete="username" autoCapitalize="none" disableAutofill={false} />
            </ControlledField>

            <div className="flex flex-col gap-1">
                <div className="flex items-center justify-between">
                    <FieldLabel htmlFor="password">Senha</FieldLabel>
                    <Link href="/reset-password" className="text-sm font-medium underline underline-offset-3">
                        Esqueci a senha
                    </Link>
                </div>
                <ControlledField name="password">
                    <PasswordInput id="password" autoComplete="current-password" />
                </ControlledField>
            </div>
        </Form>
    )
}
