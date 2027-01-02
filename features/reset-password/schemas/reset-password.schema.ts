import { z } from "zod";
import { ChallengeIdSchema } from "@/domain/auth/models/challenge.schema";
import { EmailSchema } from "@/domain/auth/models/email.schema";
import { NewPasswordSchema } from "@/domain/auth/models/password.schema";

export const RequestResetSchema = z.object({ email: EmailSchema });
export type RequestResetInput = z.infer<typeof RequestResetSchema>;

/** O que a pessoa digita no último passo. */
export const NewPasswordFormSchema = z.object({ password: NewPasswordSchema });
export type NewPasswordFormInput = z.infer<typeof NewPasswordFormSchema>;

export const CompleteResetSchema = NewPasswordFormSchema.extend({ grantId: ChallengeIdSchema });
export type CompleteResetInput = z.infer<typeof CompleteResetSchema>;
