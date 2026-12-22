import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import type { UserContextOption } from "@/domain/space/models/user-context-option.schema";
import { makeListUserSpaces } from "./list-user-spaces.use-case";

const options: UserContextOption[] = [
    { id: 3, name: "Pessoal", role: "OWNER", isDefault: true },
    { id: 9, name: "Casa", role: "ADMIN", isDefault: false },
];

beforeEach(() => {
    vi.spyOn(console, "error").mockImplementation(() => {});
});

afterEach(() => vi.restoreAllMocks());

function setup(found: UserContextOption[] | Error) {
    const calls: number[] = [];
    const listUserSpaces = makeListUserSpaces({
        findActiveByParty: async (partyId) => {
            calls.push(partyId);
            if (found instanceof Error) throw found;
            return found;
        },
    });
    return { listUserSpaces, calls };
}

describe("listUserSpaces", () => {
    it("devolve os espaços ativos da pessoa", async () => {
        const { listUserSpaces, calls } = setup(options);

        expect(await listUserSpaces(7)).toEqual({ success: true, data: options });
        expect(calls).toEqual([7]);
    });

    it("devolve lista vazia quando a pessoa não tem espaços", async () => {
        const { listUserSpaces } = setup([]);

        expect(await listUserSpaces(7)).toEqual({ success: true, data: [] });
    });

    it.each([0, -4, 1.5])("rejeita partyId %s sem consultar o banco", async (partyId) => {
        const { listUserSpaces, calls } = setup(options);

        expect(await listUserSpaces(partyId)).toEqual({ success: false, error: "Identificador de usuário inválido." });
        expect(calls).toEqual([]);
    });

    it("esconde o erro inesperado atrás de uma mensagem genérica", async () => {
        const { listUserSpaces } = setup(new Error("banco fora do ar"));

        expect(await listUserSpaces(7)).toEqual({
            success: false,
            error: "Ocorreu um erro interno. Tente novamente mais tarde.",
        });
    });
});
