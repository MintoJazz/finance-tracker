import { CircleCheck, Undo2 } from "lucide-react";
import { hasPaymentToUndo } from "@/domain/cycles/core/plan-cycle-undo";
import type { CycleStatus } from "@/domain/cycles/models/cycle-primitives.schema";
import { operationHref } from "@/domain/operations/ui/href";
import type { RecurrenceCycleCommand } from "./types";

/** Situações em que não há mais o que pagar. */
const DONE_STATUSES: ReadonlySet<CycleStatus> = new Set(["PAID", "SETTLED", "WAIVED", "TRANSFERRED"]);

/** Ações do ciclo na gaveta do mobile. */
export const RECURRENCE_CYCLE_COMMANDS: RecurrenceCycleCommand[] = [
    {
        id: "undo-payment",
        label: "Desfazer pagamento",
        icon: Undo2,
        onClick: (ctx) => ctx.onUndoPayment(ctx.item),
        // Pago na carteira ou enviado para a fatura de um cartão; o que foi só dispensado não tem pagamento.
        hidden: ({ item, isArchived }) => isArchived || !hasPaymentToUndo("RECURRENCE", item),
    },
];

/** Ações do ciclo no drawer do desktop. Quem decide mesmo se dá para pagar é o servidor, ao abrir e ao gravar. */
export const RECURRENCE_CYCLE_SIDE_COMMANDS: RecurrenceCycleCommand[] = [
    {
        id: "pay-cycle",
        label: "Marcar pagamento",
        icon: CircleCheck,
        hidden: ({ item, isArchived }) => isArchived || DONE_STATUSES.has(item.status),
        href: ({ item, recurrenceId }) =>
            operationHref({ kind: { key: "PAY_CYCLE", slice: { cycle: { type: "RECURRENCE", id: recurrenceId, from: item.from } } } }),
    },
    ...RECURRENCE_CYCLE_COMMANDS,
];
