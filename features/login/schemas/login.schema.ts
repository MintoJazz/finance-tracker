import { z } from "zod";

export const LoginSchema = z.object({
    email: z.string().trim().toLowerCase().email("E-mail inválido"),
    password: z.string(),
});

export type LoginInput = z.infer<typeof LoginSchema>;
