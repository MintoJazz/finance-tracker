import type { UseFormReturn } from "react-hook-form";
import type { CodeSlice } from "@/domain/auth/ui/blocks/code-step/types";
import type { AvatarSlice } from "@/features/signup/blocks/avatar-step/types";
import type { SignupInput } from "@/features/signup/schemas/signup.schema";

/** `callbackUrl` já validado pela page: sempre um caminho interno. */
export interface SignupViewInput {
    callbackUrl: string;
}

export type SignupStage = "details" | "code" | "avatar";

export interface SignupDetailsSlice {
    form: UseFormReturn<SignupInput>;
    error: string | null;
    onSubmit: (data: SignupInput) => Promise<void>;
}

export interface SignupViewProps {
    stage: SignupStage;
    details: SignupDetailsSlice;
    code: CodeSlice;
    avatar: AvatarSlice;
    onBackToDetails: () => void;
}
