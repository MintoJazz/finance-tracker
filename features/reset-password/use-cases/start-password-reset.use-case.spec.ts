import { describe, expect, it } from "vitest";
import { failure, success } from "@/types/result.types";
import { makeStartPasswordReset } from "./start-password-reset.use-case";

const source = { email: "ana@teste.com", ip: null };
const ticket = { challengeId: "id-1", resendInSeconds: 60 };

function setup(options: { blocked?: boolean; hasAccount?: boolean } = {}) {
    const issued: unknown[] = [];
    const start = makeStartPasswordReset({
        reserveCodeSend: async () => (options.blocked ? failure("Espere") : success(undefined)),
        findCredential: async () => (options.hasAccount ? { partyId: 1, email: source.email, passwordHash: "x" } : null),
        issueCode: async (input) => {
            issued.push(input);
            return success(ticket);
        },
    });
    return { start, issued };
}

describe("startPasswordReset", () => {
    it.each([
        ["com conta", true],
        ["sem conta", false],
    ])("%s: a resposta é a mesma", async (_case, hasAccount) => {
        const { start, issued } = setup({ hasAccount });

        expect(await start(source)).toEqual({ success: true, data: ticket });
        expect(issued).toEqual([{ purpose: "PASSWORD_RESET", email: "ana@teste.com", isDecoy: !hasAccount, payload: null }]);
    });

    it("acima do limite de envios, não abre pedido", async () => {
        const { start, issued } = setup({ blocked: true });

        expect(await start(source)).toEqual({ success: false, error: "Espere" });
        expect(issued).toEqual([]);
    });
});
