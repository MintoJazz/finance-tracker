"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { useRouter } from "next/navigation";
import { useForm } from "react-hook-form";
import { toast } from "@/components/ui/toast";
import { loginAction } from "@/features/login/actions/login.action";
import { LoginSchema, type LoginInput } from "@/features/login/schemas/login.schema";
import type { LoginViewProps } from "@/features/login/view/types";
import { runWithFeedback } from "@/lib/result-feedback";

/** Desktop e mobile não diferem no estado: a tela é uma só. */
export function useLogin(): LoginViewProps {
    const router = useRouter();
    const form = useForm<LoginInput>({
        resolver: zodResolver(LoginSchema),
        defaultValues: { email: "", password: "" },
    });

    const onSubmit = async (data: LoginInput) => {
        const outcome = await runWithFeedback(() => loginAction(data), {
            successTitle: "Login realizado",
            errorTitle: "Falha na autenticação",
        });
        if (!outcome.ok) {
            toast.add(outcome.feedback);
            return;
        }

        router.replace("/");
    };

    return { form, onSubmit };
}
