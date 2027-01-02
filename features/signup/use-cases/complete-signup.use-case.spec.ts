import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import type { AuthChallenge } from "@/domain/auth/models/challenge.schema";
import { DomainError } from "@/lib/domain-error";
import { failure, success } from "@/types/result.types";
import { makeCompleteSignup, type CompleteSignupTx } from "./complete-signup.use-case";

const challenge: AuthChallenge = {
    id: "id-1",
    purpose: "SIGNUP",
    email: "ana@teste.com",
    codeHash: "h",
    isDecoy: false,
    payload: { name: "Ana", passwordHash: "hash" },
    createdAt: new Date("2027-01-02T12:00:00Z"),
    expiresAt: new Date("2027-01-02T12:10:00Z"),
};
const input = { challengeId: "id-1", code: "123456" };
const at = new Date("2027-01-02T12:03:00Z");

beforeEach(() => {
    vi.spyOn(console, "error").mockImplementation(() => {});
});
afterEach(() => vi.restoreAllMocks());

function setup(options: { codeError?: string; failInTx?: Error } = {}) {
    const created: unknown[] = [];
    const tx: CompleteSignupTx = {
        createParty: async (party) => {
            created.push(party);
            return { id: 9, name: party.name };
        },
        createCredential: async (credential) => {
            if (options.failInTx) throw options.failInTx;
            created.push(credential);
            return credential;
        },
        createSpace: async (space) => {
            created.push(space);
            return { id: 4, name: space.name };
        },
    };
    const complete = makeCompleteSignup({
        verifyCode: async ({ purpose }) =>
            options.codeError || purpose !== "SIGNUP" ? failure(options.codeError ?? "propósito errado") : success(challenge),
        runInTransaction: (work) => work(tx),
        now: () => at,
    });
    return { complete, created };
}

describe("completeSignup", () => {
    it("com o código certo, cria pessoa sem CPF, credencial confirmada e espaço", async () => {
        const { complete, created } = setup();

        expect(await complete(input)).toEqual({ success: true, data: { partyId: 9, contextId: 4 } });
        expect(created).toEqual([
            { name: "Ana" },
            { partyId: 9, email: "ana@teste.com", passwordHash: "hash", emailVerifiedAt: at },
            { name: "Espaço de Ana", ownerPartyId: 9 },
        ]);
    });

    it("com o código errado, não cria nada", async () => {
        const { complete, created } = setup({ codeError: "Código incorreto." });

        expect(await complete(input)).toEqual({ success: false, error: "Código incorreto." });
        expect(created).toEqual([]);
    });

    it("devolve o conflito de e-mail da infra (corrida entre dois pedidos)", async () => {
        const { complete } = setup({ failInTx: new DomainError("E-mail já cadastrado") });

        expect(await complete(input)).toEqual({ success: false, error: "E-mail já cadastrado" });
    });

    it("em exceção inesperada, loga e devolve mensagem genérica", async () => {
        const { complete } = setup({ failInTx: new Error("conexão recusada") });

        expect(await complete(input)).toEqual({ success: false, error: "Ocorreu um erro interno. Tente novamente mais tarde." });
        expect(console.error).toHaveBeenCalledTimes(1);
    });
});
