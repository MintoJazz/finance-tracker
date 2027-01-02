import { CircleSlash, Undo2 } from "lucide-react";
import type { ConfirmDialogCopy } from "@/components/confirm-dialog/types";
import type { CycleAgreementType, CycleDirection } from "@/domain/cycles/models/cycle-list-item.schema";
import type { ConfirmActionMessages } from "@/hooks/use-confirm-action";

export const UNDO_CYCLE_PAYMENT_MESSAGES: ConfirmActionMessages<{ name: string }> = {
    successTitle: "Pagamento desfeito",
    successDescription: (cycle) => `Tudo o que foi pago ou recebido em "${cycle.name}" foi desfeito.`,
    errorTitle: "Erro ao desfazer pagamento",
};

/** Para onde cada valor vai, pela direção do ciclo. */
const UNDO_AMOUNTS: Readonly<Record<CycleDirection, string>> = {
    DEBIT: "Todos os pagamentos deste ciclo são desfeitos juntos, e cada valor volta para o meio de onde saiu.",
    CREDIT: "Todos os recebimentos deste ciclo são desfeitos juntos, e cada valor sai da conta em que entrou.",
};

/** Na fatura, a conta continua; nos outros, ela nasceu com o pagamento e sai junto. */
const UNDO_OUTCOMES: Readonly<Record<CycleAgreementType, string>> = {
    RECURRENCE: "O ciclo volta a ficar sem lançamento.",
    ONE_TIME: "O lançamento marcado volta a ficar em aberto.",
    INSTALLMENT: "A parcela volta a ficar em aberto.",
    CARD_INVOICE: "As compras continuam na fatura, que volta a ficar em aberto.",
};

export const undoCyclePaymentDialog = (type: CycleAgreementType, direction: CycleDirection): ConfirmDialogCopy => ({
    title: "Desfazer pagamento",
    descriptionBefore: "Deseja desfazer o pagamento de ",
    descriptionAfter: `? ${UNDO_AMOUNTS[direction]} ${UNDO_OUTCOMES[type]} O histórico guarda os lançamentos e os estornos.`,
    confirmLabel: "Sim, desfazer",
    submittingLabel: "Desfazendo...",
    icon: Undo2,
    tone: "default",
});

export const WAIVE_CYCLE_MESSAGES: ConfirmActionMessages<{ name: string }> = {
    successTitle: "Ciclo dispensado",
    successDescription: (cycle) => `"${cycle.name}" saiu das pendências. Dá para desfazer no próprio ciclo.`,
    errorTitle: "Erro ao dispensar o ciclo",
};

/** O que se confirma ao dispensar, pela direção do ciclo. */
export const waiveCycleDialog = (direction: CycleDirection): ConfirmDialogCopy => ({
    title: direction === "DEBIT" ? "Não houve cobrança" : "Não houve recebimento",
    descriptionBefore: direction === "DEBIT" ? "Confirma que não houve cobrança em " : "Confirma que não houve recebimento em ",
    descriptionAfter: `? Só este ciclo sai das pendências, sem registrar ${direction === "DEBIT" ? "gasto" : "receita"}. A recorrência continua, e dá para desfazer depois.`,
    confirmLabel: "Sim, dispensar",
    submittingLabel: "Dispensando...",
    icon: CircleSlash,
    tone: "default",
});

export const UNDO_CYCLE_WAIVER_MESSAGES: ConfirmActionMessages<{ name: string }> = {
    successTitle: "Dispensa desfeita",
    successDescription: (cycle) => `"${cycle.name}" voltou a ficar a confirmar.`,
    errorTitle: "Erro ao desfazer a dispensa",
};

export const undoCycleWaiverDialog = (direction: CycleDirection): ConfirmDialogCopy => ({
    title: "Desfazer dispensa",
    descriptionBefore: "Deseja desfazer a dispensa de ",
    descriptionAfter: `? O ciclo volta a ficar a confirmar, e você escolhe de novo se ${direction === "DEBIT" ? "pagou, se ainda vai pagar ou se não houve cobrança" : "recebeu, se ainda vai receber ou se não houve recebimento"}.`,
    confirmLabel: "Sim, desfazer",
    submittingLabel: "Desfazendo...",
    icon: Undo2,
    tone: "default",
});

export const CLEAR_INVOICE_AMOUNT_MESSAGES: ConfirmActionMessages<{ name: string }> = {
    successTitle: "Valor definido removido",
    successDescription: () => "A fatura voltou a ser a soma dos lançamentos.",
    errorTitle: "Erro ao remover o valor definido",
};

export const CLEAR_INVOICE_AMOUNT_DIALOG: ConfirmDialogCopy = {
    title: "Remover valor definido",
    descriptionBefore: "Deseja remover o valor definido da fatura ",
    descriptionAfter: "? O que está como não detalhado sai do total, e ela volta a ser só a soma dos lançamentos.",
    confirmLabel: "Sim, remover",
    submittingLabel: "Removendo...",
    icon: Undo2,
    tone: "default",
};
