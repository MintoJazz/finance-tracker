import type { UseFormReturn } from "react-hook-form";
import type { LoginInput } from "@/features/login/schemas/login.schema";

/** A tela de login não recebe dados da page. */
export type LoginViewInput = Record<string, never>;

export interface LoginViewProps {
    form: UseFormReturn<LoginInput>;
    onSubmit: (data: LoginInput) => Promise<void>;
    error: string | null;
    /** Segundos até liberar este e-mail; `0` quando não há bloqueio. */
    waitSeconds: number;
}
