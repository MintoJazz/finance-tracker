import type { AgreementAccount } from "@/domain/agreements/models/agreement-account.schema";
import type { PlannerSimulationPersonOpen } from "../types";

/** Conta do espaço e a pessoa com quem ela é; `null` quando não é com outra. */
type Charge = Pick<AgreementAccount, "id" | "type"> & { partyId: number | null };

/**
 * Tudo o que está em aberto hoje com cada pessoa, uma linha por sentido, que nunca se compensam.
 * Conta só o que já foi lançado, de qualquer data; previsto e cobrança arquivada ficam fora. O pagamento
 * que o credor não confirmou continua em aberto para ele (DIR-DOM-030).
 * Critério provisório: item 52 de `.agents/screens/agreements-planner.md`.
 */
export function sumOpenWithPeople(charges: readonly Charge[], balances: ReadonlyMap<number, number>): PlannerSimulationPersonOpen[] {
    const totals = new Map<string, PlannerSimulationPersonOpen>();
    for (const { id, type, partyId } of charges) {
        if (partyId === null || (type !== "PAYABLE" && type !== "RECEIVABLE")) continue;
        const balance = balances.get(id) ?? 0;
        // O que se deve é negativo. Uma cobrança paga a mais não abate as outras.
        const open = Math.max(0, type === "PAYABLE" ? -balance : balance);
        const key = `${type}:${partyId}`;
        totals.set(key, { partyId, type, open: (totals.get(key)?.open ?? 0) + open });
    }
    return [...totals.values()];
}
