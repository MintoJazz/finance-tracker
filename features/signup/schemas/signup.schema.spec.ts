import { describe, expect, it } from "vitest";
import { SignupSchema, SignupSearchParamsSchema } from "./signup.schema";

const form = { name: " Ana ", email: " Ana@Teste.com ", password: "dez letras" };

describe("SignupSchema", () => {
    it("normaliza nome e e-mail, e não pede CPF", () => {
        expect(SignupSchema.parse(form)).toEqual({ name: "Ana", email: "ana@teste.com", password: "dez letras" });
    });

    it("exige 10 caracteres na senha e recusa a que o hash cortaria", () => {
        expect(SignupSchema.safeParse({ ...form, password: "123456789" }).success).toBe(false);
        expect(SignupSchema.safeParse({ ...form, password: "a".repeat(72) }).success).toBe(true);
        expect(SignupSchema.safeParse({ ...form, password: "ã".repeat(37) }).success).toBe(false);
    });
});

describe("SignupSearchParamsSchema", () => {
    it.each([
        ["/planner", "/planner"],
        [undefined, "/"],
        ["https://exemplo.com", "/"],
        ["//exemplo.com", "/"],
        ["/\\exemplo.com", "/"],
    ])("callbackUrl %s vira %s", (callbackUrl, expected) => {
        expect(SignupSearchParamsSchema.parse({ callbackUrl })).toEqual({ callbackUrl: expected });
    });
});
