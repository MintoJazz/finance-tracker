import type {
    AdjustInstallmentValuesCancelItem,
    AdjustInstallmentValuesTailPoint,
    AdjustInstallmentValuesUpdateItem,
    InstallmentParcelRecord,
} from "../models/installment-records";
import type { InstallmentClosePreview } from "../models/installment-close.schema";
import { InstallmentPolicy } from "./installment-errors";
import { toContractTail } from "./installment-values-apply";

export interface InstallmentCloseInput {
    /** Parcelas atuais, em ordem cronológica. */
    parcels: InstallmentParcelRecord[];
    /** Nome do parcelamento, base da descrição "Nome (k/N)". */
    name: string;
    /** Dia civil de hoje (`YYYY-MM-DD`), para contar as atrasadas. */
    today: string;
}

export interface InstallmentClosePlan {
    preview: InstallmentClosePreview;
    /** Parcelas pagas em parte, que ficam com o valor já pago. */
    updates: AdjustInstallmentValuesUpdateItem[];
    cancellations: AdjustInstallmentValuesCancelItem[];
    /** Cartões que recebem estorno. */
    cardIds: number[];
    /** Data da última parcela que fica; `null` quando nenhuma fica. */
    newEndsAt: string | null;
    /** O que o contrato passa a valer; vazio quando basta recuar o término. */
    contractTail: AdjustInstallmentValuesTailPoint[];
}

/**
 * Encerrar antes do fim (`DIR-DOM-041`): a parcela consolidada fica como está, a paga em parte fica com o valor já
 * pago, e as outras são canceladas, inclusive as atrasadas.
 */
export function planInstallmentClose({ parcels, name, today }: InstallmentCloseInput): InstallmentClosePlan {
    const kept = parcels.filter(({ isConsolidated, settledAmount }) => isConsolidated || settledAmount > 0);
    const partial = kept.filter(({ isConsolidated }) => !isConsolidated);
    const cancelled = parcels.filter((parcel) => !kept.includes(parcel));
    InstallmentPolicy.assertHasOpenParcels(parcels.length - partial.length - cancelled.length, parcels.length);

    const isInvoice = parcels.some(({ transferEntryId, cardId }) => transferEntryId !== null || cardId !== null);
    const firstOpen = parcels.find(({ isConsolidated }) => !isConsolidated) ?? parcels[0];

    return {
        preview: {
            keptCount: kept.length,
            partialCount: partial.length,
            cancelledCount: cancelled.length,
            overdueCount: cancelled.filter(({ dueDate }) => dueDate < today).length,
        },
        updates: partial.map((parcel) => ({
            accrualEntryId: parcel.accrualEntryId,
            transferEntryId: parcel.transferEntryId,
            newAmount: parcel.settledAmount,
            description: `${name} (${kept.indexOf(parcel) + 1}/${kept.length})`,
        })),
        cancellations: cancelled.map(({ accrualEntryId, transferEntryId }) => ({ accrualEntryId, transferEntryId })),
        cardIds: [...new Set(cancelled.flatMap(({ cardId }) => (cardId === null ? [] : [cardId])))],
        newEndsAt: kept.at(-1)?.refDate ?? null,
        // Sem nenhuma parcela, o contrato do cartão também zera: sem lançamento, ele voltaria a valer como mês a mês.
        contractTail: kept.length === 0
            ? [{ date: parcels[0].refDate, amount: 0 }]
            : isInvoice
              ? []
              : toContractTail(
                    parcels[0].refDate,
                    firstOpen.refDate,
                    kept.map(({ refDate, amount, isConsolidated, settledAmount }) => ({
                        date: refDate,
                        amount: isConsolidated ? amount : settledAmount,
                    })),
                ),
    };
}
