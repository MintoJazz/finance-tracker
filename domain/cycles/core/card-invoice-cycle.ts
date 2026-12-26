import type { CycleListItem } from "@/domain/cycles/models/cycle-list-item.schema";
import type { CycleOption } from "@/domain/cycles/models/cycle-option.schema";

/**
 * A fatura do cartão na lista de ciclos (`CycleListItem`, `DIR-FE-022`): o ciclo inteiro do cartão,
 * com o que já foi pago e o que resta. Hoje parte da leitura `CycleOption`; ela sai quando a
 * agregação devolver a fatura já nesse contrato.
 */
export function toCardInvoiceCycle(option: CycleOption): CycleListItem {
    return {
        from: option.from,
        to: option.to,
        dueDate: option.dueDate,
        title: option.label,
        status: option.status,
        amount: option.totalAmount,
        paid: option.paidAmount,
        transferred: null,
        remaining: option.remainingAmount,
        links: [],
    };
}
