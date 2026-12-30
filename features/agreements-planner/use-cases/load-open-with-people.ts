import { resolveSettlementRoute } from "@/domain/agreements/core/settlement-route";
import type { AgreementAccount, SettlementLink } from "@/domain/agreements/models/agreement-account.schema";
import type { PlannerSimulationPersonOpen } from "../types";

export type LoadOpenWithPeopleDeps = {
    listAgreementAccounts: (contextId: number) => Promise<AgreementAccount[]>;
    listSettlementLinks: (balanceIds: number[], contextId: number) => Promise<SettlementLink[]>;
    sumByBalance: (balanceIds: number[]) => Promise<Map<number, number>>;
};

/**
 * Tudo o que está em aberto hoje com cada pessoa, uma linha por sentido, que nunca se compensam.
 * Conta só o que já foi lançado, de qualquer data; previsto e cobrança arquivada ficam fora. O pagamento
 * que o credor não confirmou continua em aberto para ele (DIR-DOM-030).
 * Critério provisório: item 52 de `.agents/screens/agreements-planner.md`.
 */
export function makeLoadOpenWithPeople({ listAgreementAccounts, listSettlementLinks, sumByBalance }: LoadOpenWithPeopleDeps) {
    return async (contextId: number, partyIds: number[]): Promise<PlannerSimulationPersonOpen[]> => {
        if (partyIds.length === 0) return [];
        const wanted = new Set(partyIds);

        const accounts = await listAgreementAccounts(contextId);
        const links = await listSettlementLinks(accounts.map(({ id }) => id), contextId);
        const charges = accounts.flatMap(({ id, type }) => {
            if (type !== "PAYABLE" && type !== "RECEIVABLE") return [];
            const route = resolveSettlementRoute(id, contextId, links);
            return route.kind === "OTHER_SPACE" && wanted.has(route.contextId) ? [{ id, type, partyId: route.contextId }] : [];
        });
        const balances = await sumByBalance(charges.map(({ id }) => id));

        const totals = new Map<string, PlannerSimulationPersonOpen>();
        for (const { id, type, partyId } of charges) {
            const balance = balances.get(id) ?? 0;
            // O que se deve é negativo. Uma cobrança paga a mais não abate as outras.
            const open = Math.max(0, type === "PAYABLE" ? -balance : balance);
            const key = `${type}:${partyId}`;
            totals.set(key, { partyId, type, open: (totals.get(key)?.open ?? 0) + open });
        }
        return [...totals.values()];
    };
}

export type LoadOpenWithPeople = ReturnType<typeof makeLoadOpenWithPeople>;
