import { Undo2 } from "lucide-react";
import { hasPaymentToUndo } from "@/domain/cycles/core/plan-cycle-undo";
import type { RecurrenceCycleCommand } from "./types";

/** Ações do ciclo na lista do perfil: menu da linha no desktop, gaveta no mobile. */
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
