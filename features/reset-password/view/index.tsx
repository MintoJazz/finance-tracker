"use client"

import Link from "next/link"
import { CodeStep } from "@/domain/auth/ui/blocks/code-step"
import { AuthScreen } from "@/domain/auth/ui/components/auth-screen"
import { NewPasswordForm } from "@/features/reset-password/components/new-password-form"
import { RequestResetForm } from "@/features/reset-password/components/request-reset-form"
import type { ResetPasswordViewProps } from "./types"

export function ResetPasswordView({ stage, request, code, newPassword, onRestart }: ResetPasswordViewProps) {
    if (stage === "password") {
        return (
            <AuthScreen title="Nova senha" description="Os outros aparelhos serão desconectados.">
                <NewPasswordForm {...newPassword} onBack={onRestart} />
            </AuthScreen>
        )
    }

    if (stage === "code") {
        return (
            <AuthScreen title="Digite o código" description={`Se houver uma conta com ${code.email}, o código chega em instantes.`}>
                <CodeStep code={code} submitText="Continuar" onBack={onRestart} />
            </AuthScreen>
        )
    }

    return (
        <AuthScreen
            title="Trocar a senha"
            description={
                <>
                    Lembrou a senha? <Link href="/login">Entrar</Link>
                </>
            }
        >
            <RequestResetForm {...request} />
        </AuthScreen>
    )
}
