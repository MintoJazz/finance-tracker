import { Archive, ArchiveRestore, Undo2 } from "lucide-react";
import type { ConfirmDialogCopy } from "@/components/confirm-dialog/types";
import type { ConfirmActionMessages } from "@/hooks/use-confirm-action";

type Named = { name: string };

export const ARCHIVE_RECURRENCE_MESSAGES: ConfirmActionMessages<Named> = {
    successTitle: "Recorrência arquivada",
    successDescription: (recurrence) => `A recorrência "${recurrence.name}" foi arquivada com sucesso.`,
    errorTitle: "Erro ao arquivar recorrência",
};

export const RESTORE_RECURRENCE_MESSAGES: ConfirmActionMessages<Named> = {
    successTitle: "Recorrência desarquivada",
    successDescription: (recurrence) => `A recorrência "${recurrence.name}" foi desarquivada com sucesso.`,
    errorTitle: "Erro ao desarquivar recorrência",
};

export const ARCHIVE_RECURRENCE_DIALOG: ConfirmDialogCopy = {
    title: "Arquivar recorrência",
    descriptionBefore: "Tem certeza de que deseja arquivar a recorrência ",
    descriptionAfter:
        "? O histórico de ciclos e lançamentos será preservado, mas ela deixará de aparecer nas listagens ativas.",
    confirmLabel: "Sim, arquivar",
    submittingLabel: "Arquivando...",
    icon: Archive,
    tone: "destructive",
};

export const RESTORE_RECURRENCE_DIALOG: ConfirmDialogCopy = {
    title: "Desarquivar recorrência",
    descriptionBefore: "Deseja reativar a recorrência ",
    descriptionAfter: "? Ela voltará a aparecer nas suas listagens ativas.",
    confirmLabel: "Sim, desarquivar",
    submittingLabel: "Desarquivando...",
    icon: ArchiveRestore,
    tone: "default",
};

export const UNDO_CYCLE_PAYMENT_MESSAGES: ConfirmActionMessages<Named> = {
    successTitle: "Pagamento desfeito",
    successDescription: (cycle) => `O ciclo "${cycle.name}" voltou a ficar em aberto.`,
    errorTitle: "Erro ao desfazer pagamento",
};

export const UNDO_CYCLE_PAYMENT_DIALOG: ConfirmDialogCopy = {
    title: "Desfazer pagamento",
    descriptionBefore: "Deseja desfazer o pagamento do ciclo ",
    descriptionAfter: "? O ciclo volta a ficar em aberto, e o histórico guarda o pagamento e o estorno.",
    confirmLabel: "Sim, desfazer",
    submittingLabel: "Desfazendo...",
    icon: Undo2,
    tone: "default",
};

/** Ativar/desativar não pede confirmação: só o retorno em toast. */
export const setActiveFeedback = (name: string, isActive: boolean) => ({
    successTitle: isActive ? "Recorrência ativada" : "Recorrência desativada",
    successDescription: `A recorrência "${name}" foi ${isActive ? "ativada" : "desativada"}.`,
    errorTitle: isActive ? "Erro ao ativar" : "Erro ao desativar",
});
