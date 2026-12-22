"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { toast } from "@/components/ui/toast";
import { signupAction } from "@/features/signup/actions/signup.action";
import type { SignupInput } from "@/features/signup/schemas/signup.schema";
import type { SignupStage, SignupViewInput, SignupViewProps } from "@/features/signup/view/types";
import { UNEXPECTED_ERROR_DESCRIPTION, UNEXPECTED_ERROR_TITLE } from "@/lib/result-feedback";
import { useSignupAvatar } from "./use-signup-avatar";

/** Desktop e mobile não diferem no estado: a tela é uma só. */
export function useSignup(input: SignupViewInput): SignupViewProps {
    const router = useRouter();
    // O estágio nasce do resultado do cadastro (fluxo), não é estado só visual.
    const [stage, setStage] = useState<SignupStage>("signup");
    const avatar = useSignupAvatar(() => router.push(input.callbackUrl));

    const onSubmit = async (data: SignupInput) => {
        try {
            const result = await signupAction(data);
            if (!result.success) {
                toast.add({ type: "error", title: "Falha ao cadastrar", description: result.error, priority: "high" });
                return;
            }

            toast.add({
                type: "success",
                title: "Conta criada com sucesso!",
                description: "Agora você pode adicionar sua foto de perfil.",
            });
            setStage("avatar");
        } catch (error) {
            console.error("[useSignup] Erro inesperado no cadastro:", error);
            toast.add({
                type: "error",
                title: UNEXPECTED_ERROR_TITLE,
                description: UNEXPECTED_ERROR_DESCRIPTION,
                priority: "high",
            });
        }
    };

    return { stage, form: { onSubmit }, avatar };
}
