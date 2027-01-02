"use client"

import Link from "next/link"
import { formatWait } from "@/domain/auth/core/wait-time"
import { AuthScreen } from "@/domain/auth/ui/components/auth-screen"
import { LoginForm } from "@/features/login/components/login-form"
import type { LoginViewProps } from "./types"

export function LoginView({ form, onSubmit, error, waitSeconds }: LoginViewProps) {
    const blocked = waitSeconds > 0

    return (
        <AuthScreen
            title="Entrar no FinanceTracker"
            description={
                <>
                    Ainda não tem conta? <Link href="/signup">Criar conta</Link>
                </>
            }
        >
            <LoginForm
                form={form}
                error={blocked ? `Muitas tentativas. Tente de novo em ${formatWait(waitSeconds)} ou troque a senha.` : error}
                blocked={blocked}
                onSubmit={onSubmit}
            />
        </AuthScreen>
    )
}
