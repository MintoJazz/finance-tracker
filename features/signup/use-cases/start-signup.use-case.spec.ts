import { describe, expect, it } from "vitest";
import { failure, success } from "@/types/result.types";
import { makeStartSignup } from "./start-signup.use-case";

const data = { name: "Ana", email: "ana@teste.com", password: "uma senha longa", ip: null };
const ticket = { challengeId: "id-1", resendInSeconds: 60 };

function setup(options: { blocked?: boolean; hasAccount?: boolean } = {}) {
    const issued: unknown[] = [];
    const hashed: string[] = [];
    const start = makeStartSignup({
        reserveCodeSend: async () => (options.blocked ? failure("Espere") : success(undefined)),
        findCredential: async () => (options.hasAccount ? { partyId: 1, email: data.email, passwordHash: "x" } : null),
        hashPassword: async (password) => {
            hashed.push(password);
            return "hash";
        },
        issueCode: async (input) => {
            issued.push(input);
            return success(ticket);
        },
    });
    return { start, issued, hashed };
}

describe("startSignup", () => {
    it("guarda nome e hash da senha no pedido e envia o código", async () => {
        const { start, issued } = setup();

        expect(await start(data)).toEqual({ success: true, data: ticket });
        expect(issued).toEqual([
            { purpose: "SIGNUP", email: "ana@teste.com", isDecoy: false, payload: { name: "Ana", passwordHash: "hash" } },
        ]);
    });

    it("e-mail que já tem conta: mesma resposta e mesmo trabalho, em um pedido que não dá certo", async () => {
        const { start, issued, hashed } = setup({ hasAccount: true });

        expect(await start(data)).toEqual({ success: true, data: ticket });
        expect(issued).toMatchObject([{ isDecoy: true }]);
        expect(hashed).toHaveLength(1);
    });

    it("acima do limite de envios, para antes de calcular o hash", async () => {
        const { start, issued, hashed } = setup({ blocked: true });

        expect(await start(data)).toEqual({ success: false, error: "Espere" });
        expect([...issued, ...hashed]).toEqual([]);
    });
});
