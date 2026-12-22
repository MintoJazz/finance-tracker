"use client"

import { AuthHeader } from "@/domain/auth/ui/components/auth-header"
import { AuthSocial } from "@/domain/auth/ui/components/auth-social"
import { LoginForm } from "@/features/login/components/login-form"
import type { LoginViewProps } from "./types"

export function LoginView({ form, onSubmit }: LoginViewProps) {
    return (
        <div className="flex flex-col gap-6">
            <AuthHeader
                title="Bem-vindo ao Finance Tracker"
                prompt="Não possui uma conta?"
                linkLabel="Cadastre-se"
                linkHref="/signup"
            />
            <LoginForm form={form} onSubmit={onSubmit} />
            <AuthSocial />
        </div>
    )
}
