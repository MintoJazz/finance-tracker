import { describe, expect, it } from "vitest";
import { SignupAccountStepSchema, SignupProfileStepSchema, SignupSchema, SignupSearchParamsSchema } from "./signup.schema";

const form = {
    email: "Ana@Teste.com",
    password: "123456",
    confirmPassword: "123456",
    name: "Ana Souza",
    documentNumber: "529.982.247-25",
    phone: "53999999999",
    birthDate: null,
};

describe("SignupSchema", () => {
    it("normaliza e-mail em minúsculas e CPF só com dígitos", () => {
        const parsed = SignupSchema.safeParse(form);

        expect(parsed.success && parsed.data).toMatchObject({ email: "ana@teste.com", documentNumber: "52998224725" });
    });

    it("recusa senhas diferentes", () => {
        const parsed = SignupSchema.safeParse({ ...form, confirmPassword: "outra" });

        expect(!parsed.success && parsed.error.issues[0]?.message).toBe("As senhas não coincidem");
    });

    it("recusa CPF com menos de 11 dígitos, já no passo", () => {
        const message = (schema: typeof SignupSchema | typeof SignupProfileStepSchema) => {
            const parsed = schema.safeParse({ ...form, documentNumber: "123.456.789-0" });
            return !parsed.success && parsed.error.issues[0]?.message;
        };

        expect(message(SignupSchema)).toBe("CPF deve conter 11 dígitos");
        expect(message(SignupProfileStepSchema)).toBe("CPF deve conter 11 dígitos");
    });

    it("o passo de acesso exige senhas iguais", () => {
        expect(SignupAccountStepSchema.safeParse({ ...form, confirmPassword: "x" }).success).toBe(false);
        expect(SignupAccountStepSchema.safeParse(form).success).toBe(true);
    });

    it("data de nascimento é data civil", () => {
        expect(SignupSchema.safeParse({ ...form, birthDate: "1994-03-12" }).success).toBe(true);
        expect(SignupSchema.safeParse({ ...form, birthDate: "12/03/1994" }).success).toBe(false);
    });
});

describe("SignupSearchParamsSchema", () => {
    it.each([
        ["/wallets", "/wallets"],
        ["/", "/"],
        ["https://mal.com", "/"],
        ["//mal.com", "/"],
        ["/\\mal.com", "/"],
        ["", "/"],
    ])("callbackUrl %j vira %j", (callbackUrl, expected) => {
        expect(SignupSearchParamsSchema.parse({ callbackUrl }).callbackUrl).toBe(expected);
    });

    it("sem callbackUrl, vai para /", () => {
        expect(SignupSearchParamsSchema.parse({}).callbackUrl).toBe("/");
    });
});
