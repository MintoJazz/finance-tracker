import { describe, expect, it } from "vitest";
import type { AuthChallenge } from "@/domain/auth/models/challenge.schema";
import { failure, success } from "@/types/result.types";
import { makeVerifyResetCode } from "./verify-reset-code.use-case";

const now = new Date("2027-01-02T12:00:00Z");
const challenge: AuthChallenge = {
    id: "id-1",
    purpose: "PASSWORD_RESET",
    email: "ana@teste.com",
    codeHash: "h",
    isDecoy: false,
    payload: null,
    createdAt: now,
    expiresAt: now,
};
const input = { challengeId: "id-1", code: "123456" };

describe("verifyResetCode", () => {
    it("troca o código certo por uma permissão com outro id e prazo próprio", async () => {
        const saved: AuthChallenge[] = [];
        const verify = makeVerifyResetCode({
            verifyCode: async ({ purpose }) => (purpose === "PASSWORD_RESET" ? success(challenge) : failure("propósito errado")),
            generateId: () => "grant-1",
            saveChallenge: async (grant) => void saved.push(grant),
            now: () => now,
        });

        expect(await verify(input)).toEqual({ success: true, data: { grantId: "grant-1" } });
        expect(saved).toMatchObject([
            { id: "grant-1", purpose: "PASSWORD_RESET_GRANT", email: "ana@teste.com", expiresAt: new Date("2027-01-02T12:10:00Z") },
        ]);
    });

    it("código errado não libera permissão", async () => {
        const saved: AuthChallenge[] = [];
        const verify = makeVerifyResetCode({
            verifyCode: async () => failure("Código incorreto."),
            generateId: () => "grant-1",
            saveChallenge: async (grant) => void saved.push(grant),
        });

        expect(await verify(input)).toEqual({ success: false, error: "Código incorreto." });
        expect(saved).toEqual([]);
    });
});
