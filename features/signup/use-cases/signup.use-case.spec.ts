import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { DomainError } from "@/lib/domain-error";
import type { SignupData } from "../schemas/signup.schema";
import { makeSignup, type SignupTx } from "./signup.use-case";

const data: SignupData = {
    email: "ana@teste.com",
    password: "123456",
    confirmPassword: "123456",
    name: "Ana Souza",
    documentNumber: "52998224725",
    phone: "53999999999",
    birthDate: "1994-03-12",
};
const INTERNAL = "Ocorreu um erro interno. Tente novamente mais tarde.";

beforeEach(() => {
    vi.spyOn(console, "error").mockImplementation(() => {});
});

afterEach(() => vi.restoreAllMocks());

function setup(options: { emailTaken?: boolean; documentTaken?: boolean; failInTx?: Error } = {}) {
    const created: string[] = [];
    const tx: SignupTx = {
        createParty: async (party) => {
            if (options.failInTx) throw options.failInTx;
            created.push(`party:${party.documentNumber}:${party.birthDate}`);
            return { id: 9, name: party.name };
        },
        createCredential: async (credential) => {
            created.push(`auth:${credential.email}:${credential.passwordHash}`);
            return { partyId: credential.partyId, email: credential.email };
        },
        createSpace: async (space) => {
            created.push(`space:${space.name}:${space.ownerPartyId}`);
            return { id: 4, name: space.name };
        },
    };
    const signup = makeSignup({
        findCredential: async () => (options.emailTaken ? { partyId: 1, email: data.email, passwordHash: "x" } : null),
        findPartyByDocument: async () => (options.documentTaken ? { id: 1 } : null),
        hashPassword: async () => "hash",
        runInTransaction: (work) => work(tx),
    });
    return { signup, created };
}

describe("signup", () => {
    it("cria pessoa, credencial e espaço na mesma transação", async () => {
        const { signup, created } = setup();

        expect(await signup(data)).toEqual({
            success: true,
            data: { partyId: 9, contextId: 4, name: "Ana Souza", email: "ana@teste.com" },
        });
        expect(created).toEqual(["party:52998224725:1994-03-12", "auth:ana@teste.com:hash", "space:Espaço de Ana Souza:9"]);
    });

    it("recusa e-mail já cadastrado antes de abrir a transação", async () => {
        const { signup, created } = setup({ emailTaken: true });

        expect(await signup(data)).toEqual({ success: false, error: "E-mail já cadastrado" });
        expect(created).toEqual([]);
    });

    it("recusa CPF já cadastrado", async () => {
        const { signup } = setup({ documentTaken: true });

        expect(await signup(data)).toEqual({ success: false, error: "CPF já cadastrado" });
    });

    it("devolve a mensagem do conflito de unicidade da infra (corrida)", async () => {
        const { signup } = setup({ failInTx: new DomainError("CPF já cadastrado") });

        expect(await signup(data)).toEqual({ success: false, error: "CPF já cadastrado" });
    });

    it("em exceção inesperada loga e devolve mensagem genérica", async () => {
        const { signup } = setup({ failInTx: new Error("conexão recusada") });

        expect(await signup(data)).toEqual({ success: false, error: INTERNAL });
        expect(console.error).toHaveBeenCalledTimes(1);
    });
});
