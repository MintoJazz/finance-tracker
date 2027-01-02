"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { useForm } from "react-hook-form";
import { runAuthAction } from "@/domain/auth/ui/run-auth-action";
import { useAuthCode } from "@/domain/auth/ui/use-auth-code";
import { resendAuthCodeAction } from "@/features/auth-code/actions/resend-auth-code.action";
import { completeSignupAction } from "@/features/signup/actions/complete-signup.action";
import { startSignupAction } from "@/features/signup/actions/start-signup.action";
import { SignupSchema, type SignupInput } from "@/features/signup/schemas/signup.schema";
import type { SignupStage, SignupViewInput, SignupViewProps } from "@/features/signup/view/types";
import { useSignupAvatar } from "./use-signup-avatar";

/** Desktop e mobile não diferem no estado: a tela é uma só. */
export function useSignup(input: SignupViewInput): SignupViewProps {
    const router = useRouter();
    // O estágio nasce do resultado do cadastro (fluxo), não é estado só visual.
    const [stage, setStage] = useState<SignupStage>("details");
    const [error, setError] = useState<string | null>(null);
    const [sent, setSent] = useState<SignupInput | null>(null);
    const form = useForm<SignupInput>({
        resolver: zodResolver(SignupSchema),
        defaultValues: { name: "", email: "", password: "" },
    });
    const avatar = useSignupAvatar(() => router.replace(input.callbackUrl));
    const code = useAuthCode({
        verify: completeSignupAction,
        resend: resendAuthCodeAction,
        onVerified: () => setStage("avatar"),
    });

    const onSubmit = async (data: SignupInput) => {
        setError(null);
        // Voltou e continuou sem mudar nada: o código já enviado ainda serve.
        if (code.openEmail && JSON.stringify(data) === JSON.stringify(sent)) return setStage("code");

        const result = await runAuthAction(() => startSignupAction(data));
        if (!result.success) return setError(result.error);

        setSent(data);
        code.open(result.data, data.email);
        setStage("code");
    };

    return {
        stage,
        details: { form, error, onSubmit },
        code: code.slice,
        avatar,
        onBackToDetails: () => setStage("details"),
    };
}
