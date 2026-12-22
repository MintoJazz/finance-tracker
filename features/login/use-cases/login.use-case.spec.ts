import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { makeLogin } from "./login.use-case";

const credential = { partyId: 7, email: "ana@teste.com", passwordHash: "hash" };
const input = { email: "ana@teste.com", password: "123456" };
const INTERNAL = "Ocorreu um erro interno. Tente novamente mais tarde.";

beforeEach(() => {
    vi.spyOn(console, "error").mockImplementation(() => {});
});

afterEach(() => vi.restoreAllMocks());

function setup(
    options: {
        credential?: typeof credential | null;
        passwordOk?: boolean;
        defaultSpace?: { contextId: number } | null;
        active?: Array<{ id: number }>;
        failWith?: Error;
    } = {},
) {
    const calls = { lastLogin: [] as number[], compared: [] as Array<[string, string]> };
    const login = makeLogin({
        findCredential: async () => {
            if (options.failWith) throw options.failWith;
            return options.credential === undefined ? credential : options.credential;
        },
        comparePassword: async (plain, hash) => {
            calls.compared.push([plain, hash]);
            return options.passwordOk ?? true;
        },
        markLogin: async (partyId) => {
            calls.lastLogin.push(partyId);
        },
        findDefaultSpace: async () => (options.defaultSpace === undefined ? { contextId: 3 } : options.defaultSpace),
        findActiveSpaces: async () => options.active ?? [],
    });
    return { login, calls };
}

describe("login", () => {
    it("autentica e devolve o espaço padrão", async () => {
        const { login, calls } = setup();

        expect(await login(input)).toEqual({ success: true, data: { partyId: 7, email: "ana@teste.com", contextId: 3 } });
        expect(calls.lastLogin).toEqual([7]);
        expect(calls.compared).toEqual([["123456", "hash"]]);
    });

    it("recusa e-mail desconhecido com a mesma mensagem da senha errada", async () => {
        const { login, calls } = setup({ credential: null });

        expect(await login(input)).toEqual({ success: false, error: "E-mail ou senha inválidos." });
        expect(calls.lastLogin).toEqual([]);
    });

    it("recusa senha errada sem registrar o login", async () => {
        const { login, calls } = setup({ passwordOk: false });

        expect(await login(input)).toEqual({ success: false, error: "E-mail ou senha inválidos." });
        expect(calls.lastLogin).toEqual([]);
    });

    it("sem espaço próprio ativo, usa o primeiro espaço ativo (e não o id da pessoa)", async () => {
        const { login } = setup({ defaultSpace: null, active: [{ id: 42 }, { id: 43 }] });

        expect(await login(input)).toEqual({ success: true, data: { partyId: 7, email: "ana@teste.com", contextId: 42 } });
    });

    it("sem nenhum espaço ativo, recusa o login", async () => {
        const { login } = setup({ defaultSpace: null, active: [] });

        expect(await login(input)).toEqual({ success: false, error: "Você não pertence a nenhum espaço ativo." });
    });

    it("em exceção loga e devolve mensagem genérica", async () => {
        const { login } = setup({ failWith: new Error("conexão recusada") });

        expect(await login(input)).toEqual({ success: false, error: INTERNAL });
        expect(console.error).toHaveBeenCalledTimes(1);
    });
});
