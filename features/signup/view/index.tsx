"use client"

import Link from "next/link"
import { CodeStep } from "@/domain/auth/ui/blocks/code-step"
import { AuthScreen } from "@/domain/auth/ui/components/auth-screen"
import { AvatarStep } from "@/features/signup/blocks/avatar-step"
import { SignupForm } from "@/features/signup/components/signup-form"
import type { SignupViewProps } from "./types"

export function SignupView({ stage, details, code, avatar, onBackToDetails }: SignupViewProps) {
    if (stage === "avatar") {
        return (
            <AuthScreen title="Conta criada" description="Quer colocar uma foto? Ela aparece para quem divide um espaço com você.">
                <AvatarStep avatar={avatar} />
            </AuthScreen>
        )
    }

    if (stage === "code") {
        return (
            <AuthScreen title="Confirme seu e-mail" description={`Enviamos um código de 6 dígitos para ${code.email}.`}>
                <CodeStep code={code} submitText="Confirmar" onBack={onBackToDetails} />
            </AuthScreen>
        )
    }

    return (
        <AuthScreen
            title="Criar conta"
            description={
                <>
                    Já tem conta? <Link href="/login">Entrar</Link>
                </>
            }
        >
            <SignupForm form={details.form} error={details.error} onSubmit={details.onSubmit} />
        </AuthScreen>
    )
}
