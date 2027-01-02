import { describe, expect, it } from "vitest";
import type { AuthChallenge } from "@/domain/auth/models/challenge.schema";
import { makeVerifyAuthCode } from "./verify-auth-code.use-case";

const hashCode = (id: string, code: string) => `h(${id}:${code})`;
const challenge: AuthChallenge = {
    id: "id-1",
    purpose: "SIGNUP",
    email: "ana@teste.com",
    codeHash: hashCode("id-1", "123456"),
    isDecoy: false,
    payload: { name: "Ana", passwordHash: "hash" },
    createdAt: new Date("2027-01-02T12:00:00Z"),
    expiresAt: new Date("2027-01-02T12:10:00Z"),
};
const right = { purpose: "SIGNUP" as const, challengeId: "id-1", code: "123456" };

function setup(options: { found?: AuthChallenge | null; at?: string; attempts?: number } = {}) {
    let attempts = options.attempts ?? 0;
    let open = true;
    const verify = makeVerifyAuthCode({
        findChallenge: async () => (options.found === undefined ? challenge : options.found),
        registerAttempt: async () => ++attempts,
        hashCode,
        consume: async () => {
            const first = open;
            open = false;
            return first;
        },
        now: () => new Date(options.at ?? "2027-01-02T12:05:00Z"),
    });
    return { verify, isOpen: () => open };
}

describe("verifyAuthCode", () => {
    it("aceita o código certo uma única vez", async () => {
        const { verify } = setup();

        expect(await verify(right)).toEqual({ success: true, data: challenge });
        expect(await verify(right)).toEqual({ success: false, error: "Este pedido venceu. Comece de novo." });
    });

    it("conta os erros e trava no quinto, mesmo com o código certo depois", async () => {
        const { verify, isOpen } = setup();
        const wrong = { ...right, code: "000000" };

        const errors = [];
        for (let i = 0; i < 5; i++) errors.push((await verify(wrong)).error);

        expect(errors[0]).toBe("Código incorreto. Restam 4 tentativas.");
        expect(errors[4]).toBe("Muitas tentativas com este código. Peça outro.");
        expect((await verify(right)).error).toBe("Muitas tentativas com este código. Peça outro.");
        expect(isOpen()).toBe(true);
    });

    it("recusa código vencido sem gastar tentativa", async () => {
        expect((await setup({ at: "2027-01-02T12:10:00Z" }).verify(right)).error).toBe("Este código venceu. Peça outro.");
    });

    it("pedido falso nunca acerta, e a recusa é a de código errado", async () => {
        const { verify } = setup({ found: { ...challenge, isDecoy: true } });

        expect((await verify(right)).error).toBe("Código incorreto. Restam 4 tentativas.");
    });

    it("código do cadastro não serve para trocar a senha", async () => {
        expect((await setup().verify({ ...right, purpose: "PASSWORD_RESET" })).error).toBe("Este pedido venceu. Comece de novo.");
    });
});
