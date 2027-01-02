"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { useForm, useWatch } from "react-hook-form";
import { runAuthAction } from "@/domain/auth/ui/run-auth-action";
import { useSecondsUntil } from "@/domain/auth/ui/use-seconds-until";
import { loginAction } from "@/features/login/actions/login.action";
import { LoginSchema, type LoginInput } from "@/features/login/schemas/login.schema";
import type { LoginViewProps } from "@/features/login/view/types";

/** Desktop e mobile não diferem no estado: a tela é uma só. */
export function useLogin(): LoginViewProps {
    const router = useRouter();
    const form = useForm<LoginInput>({
        resolver: zodResolver(LoginSchema),
        defaultValues: { email: "", password: "" },
    });
    const [error, setError] = useState<string | null>(null);
    const [block, setBlock] = useState<{ email: string; until: number } | null>(null);

    // O bloqueio vale para o e-mail que estourou o limite: outro e-mail libera o botão.
    const email = useWatch({ control: form.control, name: "email" }).trim().toLowerCase();
    const waitSeconds = useSecondsUntil(block?.email === email ? block.until : null);

    const onSubmit = async (data: LoginInput) => {
        setError(null);
        const result = await runAuthAction(() => loginAction(data));
        if (!result.success) return setError(result.error);
        if (result.data.status === "blocked") {
            return setBlock({ email: data.email, until: Date.now() + result.data.retryAfterSeconds * 1000 });
        }

        router.replace("/");
    };

    return { form, onSubmit, error, waitSeconds };
}
