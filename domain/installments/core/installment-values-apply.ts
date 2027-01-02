import { addMonths, differenceInCalendarMonths } from "date-fns";
import { civilToLocalNoon, toCivilString } from "@/lib/civil-date";
import type {
    AdjustInstallmentValuesAddItem,
    AdjustInstallmentValuesCancelItem,
    AdjustInstallmentValuesTailPoint,
    AdjustInstallmentValuesUpdateItem,
    InstallmentParcelStatusRecord,
} from "../models/installment-records";
import type { InstallmentValuesEditMode } from "../models/installment-values-mode.schema";
import { InstallmentDomainError, InstallmentPolicy } from "./installment-errors";
import {
    planInstallmentValuesReconciliation,
    type InstallmentValuesReconciliationPlan,
} from "./installment-values-plan";

export interface InstallmentValuesApplicationInput {
    /** Parcelas atuais, em ordem cronológica. */
    parcels: InstallmentParcelStatusRecord[];
    /** Nome do parcelamento, base da descrição "Nome (k/N)". */
    name: string;
    /** Subcategoria padrão (`Balance.parentId`), exigida para acrescentar parcelas em fatura, que nascem lançadas. */
    subcategoryId: number | null;
    newTotalInstallments: number;
    editMode: InstallmentValuesEditMode;
    /** Valor da parcela (INSTALLMENT_AMOUNT) ou valor total desejado (TOTAL_AMOUNT), em centavos. */
    targetAmount: number;
}

export interface InstallmentValuesApplication {
    plan: InstallmentValuesReconciliationPlan;
    /** Parcelamento no cartão (fatura): há `TRANSFER` ou cartão nas parcelas. */
    isInvoice: boolean;
    /** Cartão ativo das parcelas em aberto (o das últimas), ou `null` no mês a mês. */
    activeCardId: number | null;
    updates: AdjustInstallmentValuesUpdateItem[];
    cancellations: AdjustInstallmentValuesCancelItem[];
    additions: AdjustInstallmentValuesAddItem[];
    /** Verdadeiro quando a gravação cria ou altera `TRANSFER` do cartão: o cartão precisa estar ativo. */
    willWriteCardTransfers: boolean;
    /** Último vencimento depois do ajuste. */
    newEndsAt: string;
    /**
     * Cauda depois do ajuste (data e valor), para o livro de valores do contrato. Em fatura, só as parcelas em aberto;
     * mês a mês, todos os meses desde a primeira em aberto, porque a parcela existe pelo contrato.
     */
    openTail: AdjustInstallmentValuesTailPoint[];
}

type Slot =
    | { kind: "consolidated"; refDate: string; order: number }
    | { kind: "kept"; refDate: string; order: number; keptIdx: number }
    | { kind: "added"; refDate: string; order: number; addedIdx: number };

function findActiveCardId(parcels: InstallmentParcelStatusRecord[], openParcels: InstallmentParcelStatusRecord[]): number | null {
    for (let i = openParcels.length - 1; i >= 0; i -= 1) {
        if (openParcels[i].cardId != null) return openParcels[i].cardId;
    }
    for (let i = parcels.length - 1; i >= 0; i -= 1) {
        if (parcels[i].cardId != null) return parcels[i].cardId;
    }
    return null;
}

/**
 * O valor de cada mês do contrato, da primeira parcela em aberto à última que fica. A parcela já paga no meio mantém o
 * dela, para valer o mesmo se o pagamento for desfeito; o mês sem parcela vale zero, para a cancelada não voltar.
 */
export function toContractTail(firstDate: string, fromDate: string, points: AdjustInstallmentValuesTailPoint[]): AdjustInstallmentValuesTailPoint[] {
    const byMonth = new Map(points.map((point) => [point.date.slice(0, 7), point]));
    const lastMonth = [...byMonth.keys()].sort().at(-1) ?? "";
    const first = civilToLocalNoon(firstDate);
    const tail: AdjustInstallmentValuesTailPoint[] = [];
    for (let n = differenceInCalendarMonths(civilToLocalNoon(fromDate), first); ; n += 1) {
        const date = toCivilString(addMonths(first, n));
        if (date.slice(0, 7) > lastMonth) return tail;
        tail.push(byMonth.get(date.slice(0, 7)) ?? { date, amount: 0 });
    }
}

/**
 * Do pedido de "Valores e Parcelas" às parcelas a atualizar, cancelar e acrescentar. As
 * consolidadas ficam intactas; as abertas mantidas ganham o valor novo, as sobrando são
 * canceladas e as novas seguem a cadência mensal da última parcela. A numeração "k/N" segue a
 * ordem cronológica final.
 */
export function planInstallmentValuesApplication(input: InstallmentValuesApplicationInput): InstallmentValuesApplication {
    const { parcels, name, subcategoryId, newTotalInstallments, editMode, targetAmount } = input;

    const consolidatedParcels = parcels.filter((p) => p.isConsolidated);
    const openParcels = parcels.filter((p) => !p.isConsolidated);
    const consolidatedAmount = consolidatedParcels.reduce((sum, parcel) => sum + parcel.amount, 0);
    const lastExistingRefDate = parcels.length > 0 ? parcels[parcels.length - 1].refDate : null;

    const plan = planInstallmentValuesReconciliation({
        totalInstallments: parcels.length,
        consolidatedInstallments: consolidatedParcels.length,
        consolidatedAmount,
        endsAt: lastExistingRefDate,
        newTotalInstallments,
        editMode,
        targetAmount,
    });

    const isInvoice = parcels.some((parcel) => parcel.transferEntryId !== null || parcel.cardId !== null);
    const activeCardId = isInvoice ? findActiveCardId(parcels, openParcels) : null;

    const keptOpen = openParcels.slice(0, plan.keptOpenCount);
    const cancelledOpen = openParcels.slice(plan.keptOpenCount);

    const openAmounts = Array<number>(plan.targetOpenCount).fill(plan.baseOpenAmount);
    if (plan.targetOpenCount > 0) openAmounts[plan.targetOpenCount - 1] = plan.lastOpenAmount;

    keptOpen.forEach((parcel, index) => InstallmentPolicy.assertCoversPaid(parcel, openAmounts[index]));
    for (const parcel of cancelledOpen) InstallmentPolicy.assertCoversPaid(parcel, 0);

    const addedDates: string[] = [];
    if (plan.addedCount > 0) {
        if (!lastExistingRefDate) {
            throw new InstallmentDomainError(
                "Nenhuma parcela base encontrada para expandir o parcelamento.",
                "NO_BASE_PARCEL",
            );
        }
        // Mês a mês, a data conta da primeira parcela, como no contrato: o dia 31 não vira 28 depois de fevereiro.
        const baseDate = civilToLocalNoon(isInvoice ? lastExistingRefDate : parcels[0].refDate);
        const elapsed = differenceInCalendarMonths(civilToLocalNoon(lastExistingRefDate), baseDate);
        for (let i = 1; i <= plan.addedCount; i += 1) addedDates.push(toCivilString(addMonths(baseDate, elapsed + i)));
    }

    // Ordenação cronológica final para atribuir numeração (k/N) consistente.
    const slots: Slot[] = [
        ...consolidatedParcels.map((p, idx) => ({ kind: "consolidated" as const, refDate: p.refDate, order: idx })),
        ...keptOpen.map((p, idx) => ({
            kind: "kept" as const,
            refDate: p.refDate,
            order: consolidatedParcels.length + idx,
            keptIdx: idx,
        })),
        ...addedDates.map((refDate, idx) => ({
            kind: "added" as const,
            refDate,
            order: consolidatedParcels.length + keptOpen.length + idx,
            addedIdx: idx,
        })),
    ];
    slots.sort((a, b) => a.refDate.localeCompare(b.refDate) || a.order - b.order);

    const keptParcelNumber = new Map<number, number>();
    const addedParcelNumber = new Map<number, number>();
    slots.forEach((slot, index) => {
        if (slot.kind === "kept") keptParcelNumber.set(slot.keptIdx, index + 1);
        if (slot.kind === "added") addedParcelNumber.set(slot.addedIdx, index + 1);
    });

    const updates: AdjustInstallmentValuesUpdateItem[] = [];
    for (let i = 0; i < keptOpen.length; i += 1) {
        const parcel = keptOpen[i];
        const nextAmount = openAmounts[i];
        if (parcel.amount !== nextAmount) {
            const num = keptParcelNumber.get(i) ?? consolidatedParcels.length + i + 1;
            updates.push({
                accrualEntryId: parcel.accrualEntryId,
                transferEntryId: parcel.transferEntryId,
                newAmount: nextAmount,
                description: `${name} (${num}/${newTotalInstallments})`,
            });
        }
    }

    const cancellations = cancelledOpen.map((parcel) => ({
        accrualEntryId: parcel.accrualEntryId,
        transferEntryId: parcel.transferEntryId,
    }));

    const additions: AdjustInstallmentValuesAddItem[] = [];
    if (addedDates.length > 0) {
        if (isInvoice && subcategoryId == null) {
            throw new InstallmentDomainError("Subcategoria do parcelamento não encontrada.", "SUBCATEGORY_NOT_FOUND");
        }
        for (let i = 0; i < addedDates.length; i += 1) {
            const num = addedParcelNumber.get(i) ?? consolidatedParcels.length + keptOpen.length + i + 1;
            additions.push({
                date: addedDates[i],
                amount: openAmounts[keptOpen.length + i],
                description: `${name} (${num}/${newTotalInstallments})`,
            });
        }
    }

    const willWriteCardTransfers = isInvoice && (updates.some((u) => u.transferEntryId !== null) || additions.length > 0);

    const openPoints: AdjustInstallmentValuesTailPoint[] = [
        ...keptOpen.map((parcel, idx) => ({ date: parcel.refDate, amount: openAmounts[idx] })),
        ...addedDates.map((date, idx) => ({ date, amount: openAmounts[keptOpen.length + idx] })),
    ];

    const openTail = isInvoice
        ? openPoints
        : toContractTail(parcels[0].refDate, openParcels[0].refDate, [
              ...consolidatedParcels.map(({ refDate, amount }) => ({ date: refDate, amount })),
              ...openPoints,
          ]);

    return {
        plan,
        isInvoice,
        activeCardId,
        updates,
        cancellations,
        additions,
        willWriteCardTransfers,
        newEndsAt: slots[slots.length - 1].refDate,
        openTail,
    };
}
