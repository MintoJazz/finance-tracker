import { describe, expect, it } from "vitest";
import { LoginSchema } from "./login.schema";

describe("LoginSchema", () => {
    it("aceita e-mail e senha", () => {
        expect(LoginSchema.safeParse({ email: "ana@teste.com", password: "x" }).success).toBe(true);
    });

    it("recusa e-mail inválido", () => {
        expect(LoginSchema.safeParse({ email: "nao-e-email", password: "x" }).success).toBe(false);
    });

    it("normaliza o e-mail: remove espaços e converte para minúsculas", () => {
        const parsed = LoginSchema.safeParse({ email: "Ana@teste.com ", password: "x" });
        expect(parsed.success && parsed.data.email).toBe("ana@teste.com");
    });
});
