import { resolveSettlementRoute, type SettlementRoute } from "@/domain/agreements/core/settlement-route";
import type { AgreementAccount, SettlementLink } from "@/domain/agreements/models/agreement-account.schema";
import type { AggregateCyclesParams, AggregatedCycleRow } from "@/domain/cycles/core/cycle.types";
import { hasUndefinedAmount } from "@/domain/agreements/core/has-undefined-amount";
import { resolveCycleStart } from "@/domain/cycles/core/cycle-start";
import { CycleWindowEngine } from "@/domain/cycles/core/cycle-window.engine";
import type { CycleAgreementType } from "@/domain/cycles/models/cycle-list-item.schema";
import type { CycleRange } from "@/domain/cycles/models/cycle-primitives.schema";
import type { CycleRef } from "@/domain/cycles/models/cycle-ref.schema";
import { toInstallmentCycle, type InstallmentParcel } from "@/domain/installments/core/installment-cycle-item";
import { civilToLocalMidnight, toCivilString, utcDateToCivil } from "@/lib/civil-date";
import { formatCivilMonthName } from "@/lib/formatters";
import { comparePlannerCycles, plannerCycleRefKey } from "../schemas/planner-cycle.schema";
import type { EntityOption } from "@/types/entity.types";
import type { PlannerCounterparty, PlannerCycle } from "../types";

export type LoadPlannerCyclesDeps = {
    listAgreementAccounts: (contextId: number, options: { includeArchived: boolean }) => Promise<AgreementAccount[]>;
    listSettlementLinks: (balanceIds: number[], contextId: number) => Promise<SettlementLink[]>;
    findSpaceIdentities: (contextIds: number[]) => Promise<Map<number, string>>;
    aggregateCycles: (params: AggregateCyclesParams) => Promise<AggregatedCycleRow[]>;
    listInstallmentParcels: (id: number, contextId: number) => Promise<InstallmentParcel[]>;
};

/** Os ciclos que vencem no período ou só os pedidos, de qualquer período. */
export type PlannerCycleScope = { period: CycleRange } | { refs: CycleRef[] };

/** O ciclo antes de receber o que é do acordo. */
type LoadedItem = Omit<PlannerCycle, "agreement" | "isArchived" | "counterparty" | "category" | "card">;

/** O acordo ainda sem categoria, que é pedida ao pagar. */
const UNCLASSIFIED_LABEL = "A classificar";

/** O acordo arquivado mostra só o que já foi pago: arquivar não muda o passado (`DIR-DOM-010`). */
const isSettled = ({ status, paid, transferred }: LoadedItem) =>
    (status === "PAID" || status === "TRANSFERRED") && ((paid ?? 0) > 0 || (transferred ?? 0) > 0);

const toOption = ({ id, name, icon, color }: EntityOption): EntityOption => ({ id, name, icon, color });

function agreementTypeOf({ type, contract }: AgreementAccount): CycleAgreementType {
    if (type === "CREDIT") return "CARD_INVOICE";
    if (type === "INSTALLMENT") return "INSTALLMENT";
    return contract.frequency === "ONCE" ? "ONE_TIME" : "RECURRENCE";
}

/**
 * Os ciclos de todos os acordos, por vencimento. É a leitura comum da lista, dos totais e da simulação,
 * para os três mostrarem os mesmos ciclos com os mesmos valores. Quem chama já checou o acesso.
 */
export function makeLoadPlannerCycles({
    listAgreementAccounts,
    listSettlementLinks,
    findSpaceIdentities,
    aggregateCycles,
    listInstallmentParcels,
}: LoadPlannerCyclesDeps) {
    const loadParcels = async (account: AgreementAccount, contextId: number, today: Date) => {
        const parcels = await listInstallmentParcels(account.id, contextId);
        return parcels.flatMap((parcel, index) =>
            // A parcela no cartão já está na fatura.
            parcel.card
                ? []
                : [
                      {
                          ...toInstallmentCycle(parcel, index + 1, parcels.length, toCivilString(today)),
                          title: `${account.name} · ${index + 1} de ${parcels.length}`,
                          hasEntries: parcel.accrualEntryId !== null,
                      },
                  ],
        );
    };

    const loadAggregated = async (account: AgreementAccount, contextId: number, scope: PlannerCycleScope, today: Date) => {
        const { type, contract } = account;
        const froms = "refs" in scope ? scope.refs.map(({ from }) => from).sort() : null;
        const range = "period" in scope ? scope.period : { from: froms?.[0] ?? "", to: froms?.at(-1) ?? "" };

        const windows = CycleWindowEngine.generateWindows({
            agreement: {
                frequency: contract.frequency,
                interval: contract.interval,
                startsAt: resolveCycleStart(type, civilToLocalMidnight(contract.startsAt)),
                endsAt: contract.endsAt ? civilToLocalMidnight(contract.endsAt) : null,
            },
            rules: contract.rules.map((rule) => ({
                ...rule,
                agreementId: account.id,
                effectiveFrom: civilToLocalMidnight(rule.effectiveFrom),
            })),
            window: { from: civilToLocalMidnight(range.from), to: civilToLocalMidnight(range.to) },
            anchorMode: froms ? "OVERLAP" : "DUE_DATE",
        }).filter((window) => !froms || froms.includes(window.range.from));
        if (windows.length === 0) return [];

        const rows = await aggregateCycles({
            balanceId: account.id,
            contextId,
            balanceType: type,
            windows,
            today,
            isOnce: contract.frequency === "ONCE",
        });

        return rows.flatMap((row): LoadedItem[] => {
            const dueDate = utcDateToCivil(row.dueDate);
            // Sem lançamento, não há fatura, e o acordo desligado não projeta.
            if (row.movementsCount === 0 && (type === "CREDIT" || !account.isEnabled)) return [];
            const isUnrecorded = row.status === "UNRECORDED";
            // Ninguém deixou de registrar o que venceu antes do cadastro.
            if (isUnrecorded && dueDate < account.createdAt) return [];

            const isTransferred = row.transferredAmount > 0;
            return [
                {
                    from: utcDateToCivil(row.from),
                    to: utcDateToCivil(row.to),
                    dueDate,
                    title: account.name,
                    subtitle:
                        type === "CREDIT" ? `Fatura de ${formatCivilMonthName(dueDate)}` : (account.category?.name ?? UNCLASSIFIED_LABEL),
                    direction: type === "RECEIVABLE" ? "CREDIT" : "DEBIT",
                    // O atraso do que foi para a fatura é cobrado na linha dela, que também está no planner.
                    status:
                        isTransferred && row.status === "OVERDUE" && row.remainingAmount === 0 ? "TRANSFERRED" : row.status,
                    amount: hasUndefinedAmount(row) ? null : isUnrecorded ? row.expectedAmount : row.totalAmount,
                    paid: row.paidAmount,
                    transferred: isTransferred ? row.transferredAmount : null,
                    remaining: row.remainingAmount,
                    links: [],
                    hasEntries: row.movementsCount > 0,
                },
            ];
        });
    };

    return async (contextId: number, scope: PlannerCycleScope, today: Date): Promise<PlannerCycle[]> => {
        if ("refs" in scope && scope.refs.length === 0) return [];

        const accounts = await listAgreementAccounts(contextId, { includeArchived: true });
        const links = await listSettlementLinks(accounts.map(({ id }) => id), contextId);
        const wanted = "refs" in scope ? new Set(scope.refs.map(plannerCycleRefKey)) : null;

        const loaded = await Promise.all(
            accounts.map(async (account) => {
                const type = agreementTypeOf(account);
                const refs = "refs" in scope ? scope.refs.filter((ref) => ref.type === type && ref.id === account.id) : null;
                if (refs?.length === 0) return [];

                const items =
                    account.type === "INSTALLMENT"
                        ? (await loadParcels(account, contextId, today)).map((item) => ({
                              ...item,
                              subtitle: account.category?.name ?? UNCLASSIFIED_LABEL,
                          }))
                        : await loadAggregated(account, contextId, refs ? { refs } : scope, today);

                const target = toOption(account);
                const route = resolveSettlementRoute(account.id, contextId, links);
                // Cartão arquivado não recebe compra nova: a baixa volta para a carteira.
                const card = route.kind === "CARD" ? accounts.find(({ id, isArchived }) => id === route.cardId && !isArchived) : undefined;
                return items
                    .filter((item) => !account.isArchived || isSettled(item))
                    .filter(({ from, dueDate }) =>
                        "period" in scope
                            ? dueDate !== null && dueDate >= scope.period.from && dueDate <= scope.period.to
                            : wanted?.has(plannerCycleRefKey({ type, id: account.id, from })),
                    )
                    .map((item) => ({
                        item: { ...item, agreement: { type, target }, isArchived: account.isArchived, category: account.category, card: card ? toOption(card) : null },
                        route,
                    }));
            }),
        );
        const cycles = loaded.flat();

        const spaceIds = cycles.flatMap(({ route }) => (route.kind === "OTHER_SPACE" ? [route.contextId] : []));
        const names = await findSpaceIdentities([...new Set(spaceIds)]);
        const toCounterparty = (route: SettlementRoute): PlannerCounterparty | null =>
            route.kind === "OTHER_SPACE"
                ? {
                      party: { id: route.contextId, name: names.get(route.contextId) ?? "Outra pessoa", icon: null, color: null },
                      mode: route.mode,
                  }
                : null;

        return cycles.map(({ item, route }) => ({ ...item, counterparty: toCounterparty(route) })).sort(comparePlannerCycles);
    };
}

export type LoadPlannerCycles = ReturnType<typeof makeLoadPlannerCycles>;
