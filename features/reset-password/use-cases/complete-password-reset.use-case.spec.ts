import { describe, expect, it } from "vitest";
import type { AuthChallenge } from "@/domain/auth/models/challenge.schema";
import { makeCompletePasswordReset } from "./complete-password-reset.use-case";

const grant: AuthChallenge = {
    id: "grant-1",
    purpose: "PASSWORD_RESET_GRANT",
    email: "ana@teste.com",
    codeHash: "",
    isDecoy: false,
    payload: null,
    createdAt: new Date("2027-01-02T12:00:00Z"),
    expiresAt: new Date("2027-01-02T12:10:00Z"),
};
const input = { grantId: "grant-1", password: "uma senha nova", ip: null };
const EXPIRED = { success: false, error: "Este pedido venceu. Comece de novo." };

function setup(options: { found?: AuthChallenge | null; at?: string; space?: boolean } = {}) {
    const replaced: unknown[] = [];
    const cleared: string[] = [];
    let open = true;
    const at = new Date(options.at ?? "2027-01-02T12:05:00Z");
    const complete = makeCompletePasswordReset({
        findChallenge: async () => (options.found === undefined ? grant : options.found),
        consume: async () => {
            const first = open;
            open = false;
            return first;
        },
        findCredential: async () => ({ partyId: 7, email: grant.email, passwordHash: "antigo" }),
        hashPassword: async (password) => `hash(${password})`,
        replacePassword: async (partyId, hash) => void replaced.push([partyId, hash]),
        clearAttempts: async (keys) => void cleared.push(...keys),
        findDefaultSpace: async () => (options.space === false ? null : { contextId: 3 }),
        findActiveSpaces: async () => [],
        now: () => at,
    });
    return { complete, replaced, cleared };
}

describe("completePasswordReset", () => {
    it("grava a senha nova, libera o login e devolve o espaço, uma única vez", async () => {
        const { complete, replaced, cleared } = setup();

        expect(await complete(input)).toEqual({ success: true, data: { partyId: 7, contextId: 3 } });
        expect(await complete(input)).toEqual(EXPIRED);
        expect(replaced).toEqual([[7, "hash(uma senha nova)"]]);
        expect(cleared).toContain("login:email:ana@teste.com");
    });

    it("sem espaço ativo, a senha troca mesmo assim", async () => {
        const { complete, replaced } = setup({ space: false });

        expect(await complete(input)).toEqual({ success: true, data: { partyId: 7, contextId: null } });
        expect(replaced).toHaveLength(1);
    });

    it.each([
        ["inexistente", { found: null }],
        ["vencida", { at: "2027-01-02T12:10:00Z" }],
        ["que ainda é um código não confirmado", { found: { ...grant, purpose: "PASSWORD_RESET" as const } }],
    ])("permissão %s não troca a senha", async (_case, options) => {
        const { complete, replaced } = setup(options);

        expect(await complete(input)).toEqual(EXPIRED);
        expect(replaced).toEqual([]);
    });
});
