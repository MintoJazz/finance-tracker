import { REQUEST_EXPIRED } from "@/domain/auth/core/code-policy";
import type { AuthChallenge, AuthCodePurpose, VerifyCodeInput } from "@/domain/auth/models/challenge.schema";
import type { CreateCredential } from "@/domain/auth/models/credential.schema";
import type { CreateParty, PartyRef } from "@/domain/auth/models/party.schema";
import type { CreateSpaceWithOwner } from "@/domain/space/models/space.schema";
import { runSafely } from "@/lib/server/run-safely";
import { failure, success, type Result } from "@/types/result.types";
import type { RunInTransaction } from "@/types/transaction.types";

/** O que roda dentro da transação do cadastro: pessoa, credencial e espaço, tudo ou nada. */
export type CompleteSignupTx = {
    createParty: (data: CreateParty) => Promise<PartyRef>;
    createCredential: (data: CreateCredential) => Promise<{ partyId: number; email: string }>;
    createSpace: (data: CreateSpaceWithOwner) => Promise<{ id: number; name: string }>;
};

export type CompleteSignupDeps = {
    verifyCode: (input: VerifyCodeInput & { purpose: AuthCodePurpose }) => Promise<Result<AuthChallenge>>;
    runInTransaction: RunInTransaction<CompleteSignupTx>;
    now?: () => Date;
};

/**
 * Confirma o código e cria a pessoa, a credencial e o espaço pessoal; quem grava a sessão é a action.
 * O código é gasto antes, fora da transação: assim ele pode morar em outro lugar. Se a criação falhar,
 * nada fica pela metade e a pessoa pede outro código.
 */
export function makeCompleteSignup({ verifyCode, runInTransaction, now = () => new Date() }: CompleteSignupDeps) {
    return (input: VerifyCodeInput): Promise<Result<{ partyId: number; contextId: number }>> =>
        runSafely("CompleteSignup", async () => {
            const verified = await verifyCode({ ...input, purpose: "SIGNUP" });
            if (!verified.success) return verified;

            const { email, payload } = verified.data;
            if (!payload) return failure(REQUEST_EXPIRED);

            // E-mail cadastrado por outro pedido neste meio-tempo: o índice único recusa (DomainError da infra).
            const created = await runInTransaction(async (tx) => {
                const party = await tx.createParty({ name: payload.name });
                await tx.createCredential({
                    partyId: party.id,
                    email,
                    passwordHash: payload.passwordHash,
                    emailVerifiedAt: now(),
                });
                const space = await tx.createSpace({ name: `Espaço de ${payload.name}`, ownerPartyId: party.id });
                return { partyId: party.id, contextId: space.id };
            });
            return success(created);
        });
}
