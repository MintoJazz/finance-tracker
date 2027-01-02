"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { useForm } from "react-hook-form";
import { toast } from "@/components/ui/toast";
import { runAuthAction } from "@/domain/auth/ui/run-auth-action";
import { useAuthCode } from "@/domain/auth/ui/use-auth-code";
import { resendAuthCodeAction } from "@/features/auth-code/actions/resend-auth-code.action";
import { completePasswordResetAction } from "@/features/reset-password/actions/complete-password-reset.action";
import { startPasswordResetAction } from "@/features/reset-password/actions/start-password-reset.action";
import { verifyResetCodeAction } from "@/features/reset-password/actions/verify-reset-code.action";
import {
    NewPasswordFormSchema,
    RequestResetSchema,
    type NewPasswordFormInput,
    type RequestResetInput,
} from "@/features/reset-password/schemas/reset-password.schema";
import type { ResetPasswordStage, ResetPasswordViewProps } from "@/features/reset-password/view/types";

/** Desktop e mobile não diferem no estado: a tela é uma só. */
export function useResetPassword(): ResetPasswordViewProps {
    const router = useRouter();
    const [stage, setStage] = useState<ResetPasswordStage>("email");
    const [error, setError] = useState<string | null>(null);
    const [email, setEmail] = useState("");
    const [grantId, setGrantId] = useState("");
    const requestForm = useForm<RequestResetInput>({ resolver: zodResolver(RequestResetSchema), defaultValues: { email: "" } });
    const passwordForm = useForm<NewPasswordFormInput>({
        resolver: zodResolver(NewPasswordFormSchema),
        defaultValues: { password: "" },
    });
    const code = useAuthCode({
        verify: verifyResetCodeAction,
        resend: resendAuthCodeAction,
        onVerified: (data) => {
            setGrantId(data.grantId);
            setStage("password");
        },
    });

    const goTo = (next: ResetPasswordStage) => {
        setError(null);
        setStage(next);
    };

    const onRequest = async (data: RequestResetInput) => {
        setError(null);
        // Voltou e continuou com o mesmo e-mail: o código já enviado ainda serve.
        if (code.openEmail === data.email) return goTo("code");

        const result = await runAuthAction(() => startPasswordResetAction(data));
        if (!result.success) return setError(result.error);

        setEmail(data.email);
        code.open(result.data, data.email);
        goTo("code");
    };

    const onSavePassword = async ({ password }: NewPasswordFormInput) => {
        setError(null);
        const result = await runAuthAction(() => completePasswordResetAction({ grantId, password }));
        if (!result.success) return setError(result.error);

        toast.add({ type: "success", title: "Senha trocada", description: "Os outros aparelhos foram desconectados." });
        router.replace(result.data.signedIn ? "/" : "/login");
    };

    return {
        stage,
        request: { form: requestForm, error, onSubmit: onRequest },
        code: code.slice,
        newPassword: { form: passwordForm, email, error, onSubmit: onSavePassword },
        onRestart: () => goTo("email"),
    };
}
