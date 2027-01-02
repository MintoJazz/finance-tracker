import { describe, expect, it } from "vitest";
import type { AuthChallenge } from "@/domain/auth/models/challenge.schema";
import { makeIssueAuthCode } from "./issue-auth-code.use-case";

const payload = { name: "Ana", passwordHash: "hash" };
const input = { purpose: "SIGNUP" as const, email: "ana@teste.com", isDecoy: false, payload };

function setup(delivered = true) {
    const saved: AuthChallenge[] = [];
    const codes: string[] = [];
    const cleared: string[] = [];
    const issue = makeIssueAuthCode({
        generateId: () => "id-1",
        generateCode: () => "012345",
        hashCode: (id, code) => `h(${id}:${code})`,
        saveChallenge: async (challenge) => void saved.push(challenge),
        deliver: async (_challenge, code) => {
            codes.push(code);
            return delivered;
        },
        clearAttempts: async (keys) => void cleared.push(...keys),
        now: () => new Date("2027-01-02T12:00:00Z"),
    });
    return { issue, saved, codes, cleared };
}

describe("issueAuthCode", () => {
    it("guarda só o hash do código, por 10 minutos, e envia o código", async () => {
        const { issue, saved, codes } = setup();

        expect(await issue(input)).toEqual({ success: true, data: { challengeId: "id-1", resendInSeconds: 60 } });
        expect(saved).toEqual([
            {
                id: "id-1",
                purpose: "SIGNUP",
                email: "ana@teste.com",
                isDecoy: false,
                payload,
                codeHash: "h(id-1:012345)",
                createdAt: new Date("2027-01-02T12:00:00Z"),
                expiresAt: new Date("2027-01-02T12:10:00Z"),
            },
        ]);
        expect(codes).toEqual(["012345"]);
    });

    it("pedido que não pode dar certo responde igual e não guarda nome nem senha", async () => {
        const { issue, saved } = setup();

        expect(await issue({ ...input, isDecoy: true })).toEqual({ success: true, data: { challengeId: "id-1", resendInSeconds: 60 } });
        expect(saved[0].payload).toBeNull();
    });

    it("se o e-mail não sai, avisa e libera um novo pedido na hora", async () => {
        const { issue, cleared } = setup(false);

        expect(await issue(input)).toEqual({ success: false, error: "Não conseguimos enviar o e-mail. Tente de novo em instantes." });
        expect(cleared).toEqual(["code:cooldown:ana@teste.com"]);
    });
});
