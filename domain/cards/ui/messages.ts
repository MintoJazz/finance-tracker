import { Archive, ArchiveRestore } from "lucide-react";
import type { ConfirmDialogCopy } from "@/components/confirm-dialog/types";
import type { ConfirmActionMessages } from "@/hooks/use-confirm-action";

type Named = { name: string };

export const ARCHIVE_CARD_MESSAGES: ConfirmActionMessages<Named> = {
  successTitle: "Cartão arquivado",
  successDescription: (card) => `O cartão "${card.name}" foi arquivado com sucesso.`,
  errorTitle: "Erro ao arquivar cartão",
};

export const RESTORE_CARD_MESSAGES: ConfirmActionMessages<Named> = {
  successTitle: "Cartão desarquivado",
  successDescription: (card) => `O cartão "${card.name}" foi desarquivado com sucesso.`,
  errorTitle: "Erro ao desarquivar cartão",
};

export const ARCHIVE_CARD_DIALOG: ConfirmDialogCopy = {
  title: "Arquivar cartão",
  descriptionBefore: "Tem certeza de que deseja arquivar o cartão ",
  descriptionAfter:
    "? O histórico de faturas e lançamentos será preservado, mas ele deixará de aparecer nas listagens ativas.",
  confirmLabel: "Sim, arquivar",
  submittingLabel: "Arquivando...",
  icon: Archive,
  tone: "destructive",
};

export const RESTORE_CARD_DIALOG: ConfirmDialogCopy = {
  title: "Desarquivar cartão",
  descriptionBefore: "Deseja reativar o cartão ",
  descriptionAfter:
    "? Ele voltará a aparecer nas suas listagens e resumos ativos.",
  confirmLabel: "Sim, desarquivar",
  submittingLabel: "Desarquivando...",
  icon: ArchiveRestore,
  tone: "default",
};
