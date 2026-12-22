import type { CreateCredential, Credential } from "@/domain/auth/models/credential.schema";
import type { CreateParty, PartyRef } from "@/domain/auth/models/party.schema";
import type { CreateSpaceWithOwner } from "@/domain/space/models/space.schema";
import { runSafely } from "@/lib/server/run-safely";
import { failure, success, type Result } from "@/types/result.types";
import type { RunInTransaction } from "@/types/transaction.types";
import type { SignupData } from "../schemas/signup.schema";

/** O que roda dentro da transação do cadastro: pessoa, credencial e espaço, tudo ou nada. */
export type SignupTx = {
    createParty: (data: CreateParty) => Promise<PartyRef>;
    createCredential: (data: CreateCredential) => Promise<{ partyId: number; email: string }>;
    createSpace: (data: CreateSpaceWithOwner) => Promise<{ id: number; name: string }>;
};

export type SignupDeps = {
    findCredential: (email: string) => Promise<Credential | null>;
    findPartyByDocument: (documentNumber: string) => Promise<{ id: number } | null>;
    hashPassword: (password: string) => Promise<string>;
    runInTransaction: RunInTransaction<SignupTx>;
};

export type SignupResultData = { partyId: number; contextId: number; name: string; email: string };

/** Cria a pessoa, a credencial e o espaço pessoal; quem grava a sessão é a action. */
export function makeSignup(deps: SignupDeps) {
    return (data: SignupData): Promise<Result<SignupResultData>> =>
        runSafely("Signup", async () => {
            // Checagens rápidas fora da transação; a corrida é coberta pelo índice único (DomainError da infra).
            if (await deps.findCredential(data.email)) return failure("E-mail já cadastrado");
            if (await deps.findPartyByDocument(data.documentNumber)) return failure("CPF já cadastrado");

            // O hash custa caro: fica fora da transação.
            const passwordHash = await deps.hashPassword(data.password);

            const created = await deps.runInTransaction(async (tx) => {
                const party = await tx.createParty({
                    name: data.name,
                    documentNumber: data.documentNumber,
                    birthDate: data.birthDate ?? null,
                    phone: data.phone ?? null,
                });
                const credential = await tx.createCredential({ partyId: party.id, email: data.email, passwordHash });
                const space = await tx.createSpace({ name: `Espaço de ${data.name}`, ownerPartyId: party.id });

                return { partyId: party.id, contextId: space.id, name: party.name, email: credential.email };
            });

            return success(created);
        });
}
