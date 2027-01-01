import { Undo2 } from "lucide-react";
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

/** Na recorrência e no lançamento marcado, a conta nasceu com o pagamento e sai junto; nos outros, ela continua. */
const UNDO_OUTCOMES: Readonly<Record<CycleAgreementType, string>> = {
    RECURRENCE: "O ciclo volta a ficar sem lançamento.",
    ONE_TIME: "O lançamento marcado volta a ficar em aberto.",
    INSTALLMENT: "A parcela continua lançada e volta a ficar em aberto.",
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
