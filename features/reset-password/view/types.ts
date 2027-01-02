import type { UseFormReturn } from "react-hook-form";
import type { CodeSlice } from "@/domain/auth/ui/blocks/code-step/types";
import type { NewPasswordFormInput, RequestResetInput } from "@/features/reset-password/schemas/reset-password.schema";

/** A tela não recebe dados da page. */
export type ResetPasswordViewInput = Record<string, never>;

export type ResetPasswordStage = "email" | "code" | "password";

export interface RequestResetSlice {
    form: UseFormReturn<RequestResetInput>;
    error: string | null;
    onSubmit: (data: RequestResetInput) => Promise<void>;
}

export interface NewPasswordSlice {
    form: UseFormReturn<NewPasswordFormInput>;
    /** Conta que recebe a senha; serve ao gerenciador de senhas do aparelho. */
    email: string;
    error: string | null;
    onSubmit: (data: NewPasswordFormInput) => Promise<void>;
}

export interface ResetPasswordViewProps {
    stage: ResetPasswordStage;
    request: RequestResetSlice;
    code: CodeSlice;
    newPassword: NewPasswordSlice;
    onRestart: () => void;
}
