import { z } from "zod";
import { CivilDateSchema } from "@/lib/schemas/civil-date.schema";

const onlyDigits = (value: string) => value.replace(/\D/g, "");

/** Uma regra por campo: os passos do wizard e o schema final compõem estes mesmos campos. */
export const SignupFieldsSchema = z.object({
    email: z.string().trim().toLowerCase().email("Informe um e-mail válido"),
    password: z.string().min(6, "A senha deve ter pelo menos 6 caracteres"),
    confirmPassword: z.string().min(1, "Confirme sua senha"),
    name: z.string().trim().min(2, "Nome deve ter pelo menos 2 caracteres"),
    documentNumber: z.string().refine((value) => onlyDigits(value).length === 11, "CPF deve conter 11 dígitos"),
    phone: z.string().trim().optional(),
    birthDate: CivilDateSchema.nullable().optional(),
});

const passwordsMatch = {
    check: (data: { password: string; confirmPassword: string }) => data.password === data.confirmPassword,
    params: { message: "As senhas não coincidem", path: ["confirmPassword"] },
};

/** Passo "Acesso & Segurança". */
export const SignupAccountStepSchema = SignupFieldsSchema.pick({ email: true, password: true, confirmPassword: true }).refine(
    passwordsMatch.check,
    passwordsMatch.params,
);

/** Passo "Dados Pessoais". */
export const SignupProfileStepSchema = SignupFieldsSchema.pick({
    name: true,
    documentNumber: true,
    phone: true,
    birthDate: true,
});

export const SignupSchema = SignupFieldsSchema.extend({
    documentNumber: SignupFieldsSchema.shape.documentNumber.transform(onlyDigits),
}).refine(passwordsMatch.check, passwordsMatch.params);

/** O que o formulário envia (CPF ainda com pontuação). */
export type SignupInput = z.input<typeof SignupSchema>;
/** O que o use case recebe depois do `safeParse`. */
export type SignupData = z.output<typeof SignupSchema>;

/** Destino depois do cadastro: só caminho interno; qualquer outra coisa cai em `/`. */
export const SignupSearchParamsSchema = z.object({
    callbackUrl: z
        .string()
        .refine((value) => value.startsWith("/") && !value.startsWith("//") && !value.startsWith("/\\"))
        .catch("/"),
});

export type SignupResultData = { partyId: number; contextId: number; name: string; email: string };
