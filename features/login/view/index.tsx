"use client"

import Link from "next/link"
import { formatWait } from "@/domain/auth/core/wait-time"
import { AuthAlert } from "@/domain/auth/ui/components/auth-alert"
import { AuthScreen } from "@/domain/auth/ui/components/auth-screen"
import { LoginForm } from "@/features/login/components/login-form"
import type { LoginViewProps } from "./types"

export function LoginView({ form, onSubmit, error, waitSeconds }: LoginViewProps) {
    const blocked = waitSeconds > 0

    return (
        <AuthScreen title="Entrar" description="Acesse suas carteiras, cartões e planejamento.">
            {blocked && (
                <AuthAlert tone="wait" title="Muitas tentativas">
                    Tente de novo em {formatWait(waitSeconds)} ou{" "}
                    <Link href="/reset-password" className="font-medium text-foreground underline underline-offset-3">
                        troque a senha
                    </Link>
                    .
                </AuthAlert>
            )}
            {!blocked && error && <AuthAlert title={error} />}
            <LoginForm form={form} blocked={blocked} onSubmit={onSubmit} />
            <p className="text-center text-sm text-muted-foreground">
                Ainda não tem conta?{" "}
                <Link href="/signup" className="font-medium text-foreground underline underline-offset-3">
                    Criar conta
                </Link>
            </p>
        </AuthScreen>
    )
}
