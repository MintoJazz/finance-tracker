"use client"

import { AuthHeader } from "@/domain/auth/ui/components/auth-header"
import { AuthSocial } from "@/domain/auth/ui/components/auth-social"
import { AvatarStep } from "@/features/signup/blocks/avatar-step"
import { SignupForm } from "@/features/signup/components/signup-form"
import type { SignupViewProps } from "./types"

export function SignupView({ stage, form, avatar }: SignupViewProps) {
    if (stage === "avatar") {
        return (
            <div className="flex flex-col gap-4">
                <AvatarStep avatar={avatar} />
            </div>
        )
    }

    return (
        <div className="flex flex-col gap-6">
            <AuthHeader title="Crie sua Conta" prompt="Já possui uma conta?" linkLabel="Entrar" linkHref="/login" />
            <SignupForm onSubmit={form.onSubmit} />
            <AuthSocial />
        </div>
    )
}
