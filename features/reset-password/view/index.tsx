"use client"

import { CodeStep } from "@/domain/auth/ui/blocks/code-step"
import { AuthAlert } from "@/domain/auth/ui/components/auth-alert"
import { AuthScreen } from "@/domain/auth/ui/components/auth-screen"
import { NewPasswordForm } from "@/features/reset-password/components/new-password-form"
import { RequestResetForm } from "@/features/reset-password/components/request-reset-form"
import type { ResetPasswordViewProps } from "./types"

export function ResetPasswordView({ stage, request, code, newPassword, onRestart }: ResetPasswordViewProps) {
    if (stage === "password") {
        return (
            <AuthScreen title="Nova senha" description="Os outros aparelhos serão desconectados." back={onRestart}>
                {newPassword.error && <AuthAlert title={newPassword.error} />}
                <NewPasswordForm form={newPassword.form} email={newPassword.email} onSubmit={newPassword.onSubmit} />
            </AuthScreen>
        )
    }

    if (stage === "code") {
        return (
            <AuthScreen
                title="Digite o código"
                description={`Se houver uma conta com ${code.email}, o código chega em instantes.`}
                back={onRestart}
            >
                <CodeStep code={code} submitText="Continuar" />
            </AuthScreen>
        )
    }

    return (
        <AuthScreen title="Trocar a senha" description="Enviamos um código para o e-mail da sua conta." back="/login">
            {request.error && <AuthAlert title={request.error} />}
            <RequestResetForm form={request.form} onSubmit={request.onSubmit} />
        </AuthScreen>
    )
}
