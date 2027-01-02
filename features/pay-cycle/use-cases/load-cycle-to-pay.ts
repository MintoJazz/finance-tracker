import { resolveSettlementRoute } from "@/domain/agreements/core/settlement-route";
import type { AgreementAccount, SettlementLink } from "@/domain/agreements/models/agreement-account.schema";
import type { AggregateCyclesParams, AggregatedCycleRow } from "@/domain/cycles/core/cycle.types";
import { resolveCycleStart } from "@/domain/cycles/core/cycle-start";
import { CycleWindowEngine } from "@/domain/cycles/core/cycle-window.engine";
import type { CycleToPay } from "@/domain/cycles/core/plan-cycle-payment";
import type { CycleRange } from "@/domain/cycles/models/cycle-primitives.schema";
import type { CycleRef } from "@/domain/cycles/models/cycle-ref.schema";
import { toInstallmentCycle } from "@/domain/installments/core/installment-cycle-item";
import type { InstallmentParcelRecord } from "@/domain/installments/models/installment-records";
import { civilToLocalMidnight, toCivilString, utcDateToCivil } from "@/lib/civil-date";
import { DomainError } from "@/lib/domain-error";
import type { EntityOption } from "@/types/entity.types";

export type LoadCycleToPayDeps = {
    listAgreementAccounts: (contextId: number) => Promise<AgreementAccount[]>;
    listSettlementLinks: (balanceIds: number[], contextId: number) => Promise<SettlementLink[]>;
    aggregateCycles: (params: AggregateCyclesParams) => Promise<AggregatedCycleRow[]>;
    listParcelsStatus: (installmentId: number, contextId: number) => Promise<InstallmentParcelRecord[]>;
};

export interface LoadedCycleToPay {
    cycle: CycleToPay;
    /** Competências que pertencem ao ciclo; `null` no acordo avulso, em que todas pertencem. */
    period: CycleRange | null;
    /** Identidade do acordo, para a tela. */
    agreement: EntityOption;
    /** "Parcela 3 de 10"; nulo fora do parcelamento. */
    parcel: string | null;
    /** Cartão que paga o acordo, quando há um ativo. */
    cardId: number | null;
    /** Carteira sugerida no acordo; pode estar arquivada. */
    walletId: number | null;
}

const notFound = () => new DomainError("Este ciclo não existe mais. Atualize a página e tente de novo.");

/**
 * O ciclo como está no razão agora, para pagar ou desfazer. Recusa o que não é um ciclo do espaço e o
 * acordo cuja baixa é em outro espaço, que não se paga por aqui. Quem chama já checou o acesso.
 */
export function makeLoadCycleToPay({ listAgreementAccounts, listSettlementLinks, aggregateCycles, listParcelsStatus }: LoadCycleToPayDeps) {
    const loadParcel = async (account: AgreementAccount, ref: CycleRef, contextId: number, today: Date) => {
        const parcels = await listParcelsStatus(account.id, contextId);
        for (const [index, parcel] of parcels.entries()) {
            // Mesma projeção das listas: é ela que diz o início do ciclo que a tela mostrou.
            const item = toInstallmentCycle({ ...parcel, card: null }, index + 1, parcels.length, toCivilString(today));
            if (item.from !== ref.from) continue;
            return {
                parcel: item.title,
                period: { from: parcel.windowFrom, to: parcel.windowTo },
                cycle: {
                    to: item.to,
                    dueDate: parcel.dueDate,
                    hasEntries: parcel.accrualEntryId !== null,
                    // A parcela no cartão já foi para a fatura: não resta nada nela.
                    remaining: parcel.cardId === null ? item.remaining : 0,
                    // Zero quando o contrato não conhece a parcela: aí ela é só o que foi lançado.
                    expected: parcel.contractAmount ?? 0,
                    billDescription: `${account.name} (${index + 1}/${parcels.length})`,
                    competence: parcel.refDate,
                },
            };
        }
        throw notFound();
    };

    const loadAggregated = async (account: AgreementAccount, ref: CycleRef, contextId: number, today: Date) => {
        const { type, contract } = account;
        const isOnce = contract.frequency === "ONCE";
        const day = civilToLocalMidnight(ref.from);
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
            window: { from: day, to: day },
            anchorMode: "OVERLAP",
        }).filter((window) => window.range.from === ref.from);
        const [row] =
            windows.length > 0
                ? await aggregateCycles({ balanceId: account.id, contextId, balanceType: type, windows, today, isOnce })
                : [];
        if (!row) throw notFound();

        const to = utcDateToCivil(row.to);
        const hasEntries = row.movementsCount > 0;
        return {
            parcel: null,
            period: isOnce ? null : { from: ref.from, to },
            cycle: {
                to,
                dueDate: utcDateToCivil(row.dueDate),
                hasEntries,
                // Sem lançamento, a agregação devolve o previsto como restante até o vencimento.
                remaining: hasEntries ? row.remainingAmount : 0,
                expected: row.expectedAmount,
                competence: null,
            },
        };
    };

    return async (contextId: number, ref: CycleRef, today: Date): Promise<LoadedCycleToPay> => {
        const accounts = await listAgreementAccounts(contextId);
        const account = accounts.find(({ id }) => id === ref.id);
        if (!account || agreementTypeOf(account) !== ref.type) throw notFound();

        const links = await listSettlementLinks(accounts.map(({ id }) => id), contextId);
        const route = resolveSettlementRoute(account.id, contextId, links);
        if (route.kind === "OTHER_SPACE") {
            throw new DomainError("Este acordo é com outra pessoa. O pagamento dele ainda não pode ser registrado por aqui.");
        }

        const { period, parcel, cycle } =
            ref.type === "INSTALLMENT"
                ? await loadParcel(account, ref, contextId, today)
                : await loadAggregated(account, ref, contextId, today);
        // Acordo desativado não projeta: o ciclo sem lançamento dele não aparece em tela nenhuma.
        if (!cycle.hasEntries && !account.isEnabled) throw notFound();

        const card = route.kind === "CARD" ? accounts.find(({ id }) => id === route.cardId) : undefined;
        return {
            period,
            parcel,
            agreement: { id: account.id, name: account.name, icon: account.icon, color: account.color },
            cardId: card?.id ?? null,
            walletId: route.kind === "WALLET" ? route.walletId : null,
            cycle: {
                ...cycle,
                ref,
                description: account.name,
                direction: account.type === "RECEIVABLE" ? "CREDIT" : "DEBIT",
                categoryId: account.category?.id ?? null,
            },
        };
    };
}

export type LoadCycleToPay = ReturnType<typeof makeLoadCycleToPay>;

function agreementTypeOf({ type, contract }: AgreementAccount): CycleRef["type"] {
    if (type === "CREDIT") return "CARD_INVOICE";
    if (type === "INSTALLMENT") return "INSTALLMENT";
    return contract.frequency === "ONCE" ? "ONE_TIME" : "RECURRENCE";
}
