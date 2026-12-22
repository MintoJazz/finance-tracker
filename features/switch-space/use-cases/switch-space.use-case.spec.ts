import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import type { ContextMember } from "@/domain/space/models/context-member.schema";
import { makeSwitchSpace } from "./switch-space.use-case";

const session = { partyId: 7, contextId: 1 };
const DENIED = "Você não tem permissão para acessar este espaço financeiro.";
const INTERNAL = "Ocorreu um erro interno. Tente novamente mais tarde.";
const member = (status: ContextMember["status"], role: ContextMember["role"] = "MEMBER"): ContextMember => ({
    contextId: 3,
    partyId: 7,
    role,
    status,
});

beforeEach(() => {
    vi.spyOn(console, "error").mockImplementation(() => {});
});

afterEach(() => vi.restoreAllMocks());

function setup(found: ContextMember | null | Error) {
    const calls: Array<[number, number]> = [];
    const switchSpace = makeSwitchSpace({
        findMember: async (contextId, partyId) => {
            calls.push([contextId, partyId]);
            if (found instanceof Error) throw found;
            return found;
        },
    });
    return { switchSpace, calls };
}

describe("switchSpace", () => {
    it.each(["OWNER", "ADMIN", "MEMBER", "DEPENDENT"] as const)("troca para o espaço em que a pessoa é %s ativo", async (role) => {
        const { switchSpace, calls } = setup(member("ACTIVE", role));

        expect(await switchSpace(session, 3)).toEqual({ success: true, data: { contextId: 3 } });
        expect(calls).toEqual([[3, 7]]);
    });

    it("nega quando não há vínculo", async () => {
        const { switchSpace } = setup(null);

        expect(await switchSpace(session, 3)).toEqual({ success: false, error: DENIED });
    });

    it.each(["PENDING", "REMOVED"] as const)("nega quando o vínculo está %s, mesmo sendo dono", async (status) => {
        const { switchSpace } = setup(member(status, "OWNER"));

        expect(await switchSpace(session, 3)).toEqual({ success: false, error: DENIED });
    });

    it("esconde o erro inesperado atrás de uma mensagem genérica", async () => {
        const { switchSpace } = setup(new Error("banco fora do ar"));

        expect(await switchSpace(session, 3)).toEqual({ success: false, error: INTERNAL });
    });
});
