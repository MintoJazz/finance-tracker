import { z } from "zod";
import { EmailSchema } from "@/domain/auth/models/email.schema";

export const LoginSchema = z.object({
    email: EmailSchema,
    password: z.string().min(1, "Digite sua senha").max(200, "E-mail ou senha inválidos."),
});

export type LoginInput = z.infer<typeof LoginSchema>;

/** Resposta do login para a tela: entrou, ou precisa esperar por excesso de tentativas. */
export type LoginOutcome = { status: "signed-in" } | { status: "blocked"; retryAfterSeconds: number };
