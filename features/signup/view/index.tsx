"use client"

import Link from "next/link"
import { CodeStep } from "@/domain/auth/ui/blocks/code-step"
import { AuthAlert } from "@/domain/auth/ui/components/auth-alert"
import { AuthScreen } from "@/domain/auth/ui/components/auth-screen"
import { AvatarStep } from "@/features/signup/blocks/avatar-step"
import { SignupForm } from "@/features/signup/components/signup-form"
import type { SignupViewProps } from "./types"

export function SignupView({ stage, details, code, avatar, onBackToDetails }: SignupViewProps) {
    if (stage === "avatar") {
        return (
            <AuthScreen bare title="Conta criada" description="Quer colocar uma foto? Ela aparece para quem divide um espaço com você.">
                <AvatarStep avatar={avatar} />
            </AuthScreen>
        )
    }

    if (stage === "code") {
        return (
            <AuthScreen
                title="Confirme seu e-mail"
                description={`Enviamos um código de 6 dígitos para ${code.email}.`}
                back={onBackToDetails}
            >
                <CodeStep code={code} submitText="Confirmar" />
            </AuthScreen>
        )
    }

    return (
        <AuthScreen title="Criar conta" description="Leva menos de um minuto." back="/login">
            {details.error && <AuthAlert title={details.error} />}
            <SignupForm form={details.form} onSubmit={details.onSubmit} />
            <p className="text-center text-sm text-muted-foreground">
                Já tem conta?{" "}
                <Link href="/login" className="font-medium text-foreground underline underline-offset-3">
                    Entrar
                </Link>
            </p>
        </AuthScreen>
    )
}
