import { z } from "zod";

export const LoginSchema = z.object({
    email: z.string().email("E-mail inválido"),
    password: z.string(),
});

export type LoginInput = z.infer<typeof LoginSchema>;
