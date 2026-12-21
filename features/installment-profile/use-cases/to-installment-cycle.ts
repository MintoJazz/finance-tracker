import { endOfMonth, startOfMonth } from "date-fns";
import type { CycleListItem } from "@/domain/cycles/models/cycle-list-item.schema";
import { civilToLocalNoon, toCivilString } from "@/lib/civil-date";
import type { EntityOption } from "@/types/entity.types";
import type { InstallmentParcelRecord } from "@/domain/installments/models/installment-records";

export type InstallmentParcel = InstallmentParcelRecord & { card: EntityOption | null };

/**
 * A parcela na lista de ciclos. Em fatura ela vai inteira para a fatura: não tem valor pago nem
 * restante próprios, e a situação diz se está transferida, paga ou atrasada.
 */
export function toInstallmentCycle(
    parcel: InstallmentParcel,
    number: number,
    total: number,
    today: string
): CycleListItem {
    const month = civilToLocalNoon(parcel.refDate);
    const open = parcel.dueDate < today ? "OVERDUE" : null;
    const base = {
        from: toCivilString(startOfMonth(month)),
        to: toCivilString(endOfMonth(month)),
        dueDate: parcel.dueDate,
        title: `Parcela ${number} de ${total}`,
        amount: parcel.amount,
    };

    if (parcel.card) {
        return {
            ...base,
            status: parcel.isPaid ? "PAID" : (open ?? "TRANSFERRED"),
            paid: null,
            transferred: null,
            remaining: 0,
            links: [
                {
                    type: "CREDIT",
                    label: "Fatura",
                    target: parcel.card,
                    period: { from: parcel.windowFrom, to: parcel.windowTo },
                },
            ],
        };
    }

    return {
        ...base,
        status: parcel.isPaid ? "PAID" : (open ?? "PENDING"),
        paid: parcel.settledAmount,
        transferred: null,
        remaining: parcel.amount - parcel.settledAmount,
        links: [],
    };
}
