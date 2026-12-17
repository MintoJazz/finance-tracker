import { Archive, ArchiveRestore } from "lucide-react";
import type { ConfirmDialogCopy } from "@/components/confirm-dialog/types";
import type { ConfirmActionMessages } from "@/hooks/use-confirm-action";

type Named = { name: string };

export const ARCHIVE_WALLET_MESSAGES: ConfirmActionMessages<Named> = {
  successTitle: "Carteira arquivada",
  successDescription: (wallet) => `A carteira "${wallet.name}" foi arquivada com sucesso.`,
  errorTitle: "Erro ao arquivar carteira",
};

export const RESTORE_WALLET_MESSAGES: ConfirmActionMessages<Named> = {
  successTitle: "Carteira desarquivada",
  successDescription: (wallet) => `A carteira "${wallet.name}" foi desarquivada com sucesso.`,
  errorTitle: "Erro ao desarquivar carteira",
};

export const ARCHIVE_WALLET_DIALOG: ConfirmDialogCopy = {
  title: "Arquivar carteira",
  descriptionBefore: "Tem certeza de que deseja arquivar a carteira ",
  descriptionAfter:
    "? Suas movimentações e saldo serão preservados, mas ela deixará de aparecer nas listagens ativas.",
  confirmLabel: "Sim, arquivar",
  submittingLabel: "Arquivando...",
  icon: Archive,
  tone: "destructive",
};

export const RESTORE_WALLET_DIALOG: ConfirmDialogCopy = {
  title: "Desarquivar carteira",
  descriptionBefore: "Deseja reativar a carteira ",
  descriptionAfter: "? Ela voltará a aparecer nas suas listagens e resumos ativos.",
  confirmLabel: "Sim, desarquivar",
  submittingLabel: "Desarquivando...",
  icon: ArchiveRestore,
  tone: "default",
};
