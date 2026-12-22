import type { AvatarSlice } from "@/features/signup/blocks/avatar-step/types";
import type { SignupInput } from "@/features/signup/schemas/signup.schema";

/** `callbackUrl` já validado pela page: sempre um caminho interno. */
export interface SignupViewInput {
    callbackUrl: string;
}

export type SignupStage = "signup" | "avatar";

export type { AvatarSlice };

export interface SignupFormSlice {
    onSubmit: (data: SignupInput) => Promise<void>;
}


export interface SignupViewProps {
    stage: SignupStage;
    form: SignupFormSlice;
    avatar: AvatarSlice;
}
