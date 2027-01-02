import { describe, expect, it } from "vitest";
import type { AuthChallenge } from "@/domain/auth/models/challenge.schema";
import { failure, success } from "@/types/result.types";
import { makeResendAuthCode } from "./resend-auth-code.use-case";

const challenge: AuthChallenge = {
    id: "id-1",
    purpose: "SIGNUP",
    email: "ana@teste.com",
    codeHash: "antigo",
    isDecoy: false,
    payload: { name: "Ana", passwordHash: "hash" },
    createdAt: new Date("2027-01-02T11:30:00Z"),
    expiresAt: new Date("2027-01-02T11:40:00Z"),
};
const input = { challengeId: "id-1", ip: null };

function setup(options: { found?: AuthChallenge | null; blocked?: boolean; replaced?: boolean; delivered?: boolean } = {}) {
    const replaced: unknown[] = [];
    const sent: string[] = [];
    const resend = makeResendAuthCode({
        findChallenge: async () => (options.found === undefined ? challenge : options.found),
        reserveCodeSend: async () => (options.blocked ? failure("Espere") : success(undefined)),
        generateCode: () => "654321",
        hashCode: (id, code) => `h(${id}:${code})`,
        replaceCode: async (id, next) => {
            replaced.push({ id, ...next });
            return options.replaced ?? true;
        },
        deliver: async (_challenge, code) => {
            sent.push(code);
            return options.delivered ?? true;
        },
        clearAttempts: async () => {},
        now: () => new Date("2027-01-02T12:00:00Z"),
    });
    return { resend, replaced, sent };
}

describe("resendAuthCode", () => {
    it("troca o código de um pedido vencido e renova o prazo", async () => {
        const { resend, replaced, sent } = setup();

        expect(await resend(input)).toEqual({ success: true, data: { challengeId: "id-1", resendInSeconds: 60 } });
        expect(replaced).toEqual([{ id: "id-1", codeHash: "h(id-1:654321)", expiresAt: new Date("2027-01-02T12:10:00Z") }]);
        expect(sent).toEqual(["654321"]);
    });

    it("dentro da espera, mantém o código atual e não envia nada", async () => {
        const { resend, replaced, sent } = setup({ blocked: true });

        expect(await resend(input)).toEqual({ success: false, error: "Espere" });
        expect([...replaced, ...sent]).toEqual([]);
    });

    it.each([
        ["inexistente", { found: null }],
        ["de permissão de troca de senha", { found: { ...challenge, purpose: "PASSWORD_RESET_GRANT" as const } }],
        ["usado no meio do caminho", { replaced: false }],
    ])("pedido %s: manda começar de novo, sem enviar", async (_case, options) => {
        const { resend, sent } = setup(options);

        expect(await resend(input)).toEqual({ success: false, error: "Este pedido venceu. Comece de novo." });
        expect(sent).toEqual([]);
    });

    it("avisa quando o e-mail não sai", async () => {
        expect((await setup({ delivered: false }).resend(input)).error).toMatch("Não conseguimos enviar");
    });
});
