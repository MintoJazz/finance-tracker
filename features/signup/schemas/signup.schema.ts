import { z } from "zod";
import { EmailSchema } from "@/domain/auth/models/email.schema";
import { NewPasswordSchema } from "@/domain/auth/models/password.schema";

export const SignupSchema = z.object({
    name: z.string().trim().min(2, "O nome deve ter pelo menos 2 caracteres").max(80, "O nome deve ter no máximo 80 caracteres"),
    email: EmailSchema,
    password: NewPasswordSchema,
});

export type SignupInput = z.infer<typeof SignupSchema>;

/** Destino depois do cadastro: só caminho interno; qualquer outra coisa cai em `/`. */
export const SignupSearchParamsSchema = z.object({
    callbackUrl: z
        .string()
        .refine((value) => value.startsWith("/") && !value.startsWith("//") && !value.startsWith("/\\"))
        .catch("/"),
});
