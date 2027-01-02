import { Archive, ArchiveRestore, CircleSlash, Trash2 } from "lucide-react";
import type { ConfirmDialogCopy } from "@/components/confirm-dialog/types";
import type { InstallmentClosePreview } from "@/domain/installments/models/installment-close.schema";
import type { ConfirmActionMessages } from "@/hooks/use-confirm-action";

type Named = { name: string };

export const ARCHIVE_INSTALLMENT_MESSAGES: ConfirmActionMessages<Named> = {
    successTitle: "Parcelamento arquivado",
    successDescription: ({ name }) => `"${name}" foi para os parcelamentos arquivados.`,
    errorTitle: "Erro ao arquivar parcelamento",
};

export const RESTORE_INSTALLMENT_MESSAGES: ConfirmActionMessages<Named> = {
    successTitle: "Parcelamento desarquivado",
    successDescription: ({ name }) => `"${name}" voltou para a sua lista.`,
    errorTitle: "Erro ao desarquivar parcelamento",
};

export const CLOSE_INSTALLMENT_MESSAGES: ConfirmActionMessages<Named> = {
    successTitle: "Parcelamento encerrado",
    successDescription: ({ name }) => `O que faltava de "${name}" foi cancelado.`,
    errorTitle: "Erro ao encerrar parcelamento",
};

export const DISCARD_INSTALLMENT_MESSAGES: ConfirmActionMessages<Named> = {
    successTitle: "Parcelamento excluído",
    successDescription: ({ name }) => `As parcelas de "${name}" saíram das faturas.`,
    errorTitle: "Erro ao excluir parcelamento",
};

export const DISCARD_INSTALLMENT_DIALOG: ConfirmDialogCopy = {
    title: "Excluir parcelamento",
    descriptionBefore: "Deseja excluir ",
    descriptionAfter: "? É para cadastro errado: todas as parcelas saem das faturas, também das já fechadas, e o limite do cartão volta. Não dá para desfazer.",
    confirmLabel: "Sim, excluir",
    submittingLabel: "Excluindo...",
    icon: Trash2,
    tone: "destructive",
};

export const ARCHIVE_INSTALLMENT_DIALOG: ConfirmDialogCopy = {
    title: "Arquivar parcelamento",
    descriptionBefore: "Deseja arquivar ",
    descriptionAfter: "? Ele sai da lista, mas as parcelas e os pagamentos ficam como estão. Você pode desarquivar quando quiser.",
    confirmLabel: "Sim, arquivar",
    submittingLabel: "Arquivando...",
    icon: Archive,
    tone: "default",
};

export const RESTORE_INSTALLMENT_DIALOG: ConfirmDialogCopy = {
    title: "Desarquivar parcelamento",
    descriptionBefore: "Deseja desarquivar ",
    descriptionAfter: "? Ele volta a aparecer na sua lista de parcelamentos.",
    confirmLabel: "Sim, desarquivar",
    submittingLabel: "Desarquivando...",
    icon: ArchiveRestore,
    tone: "default",
};

const strong = (text: string) => <strong className="font-medium text-foreground">{text}</strong>;

function CloseSummary({ keptCount, partialCount, cancelledCount, overdueCount }: InstallmentClosePreview) {
    return (
        <>
            {cancelledCount > 0 && (
                <>
                    {strong(cancelledCount === 1 ? "1 parcela será cancelada" : `${cancelledCount} parcelas serão canceladas`)}
                    {overdueCount > 0 && `, ${overdueCount === 1 ? "1 delas atrasada" : `${overdueCount} delas atrasadas`}`}.{" "}
                </>
            )}
            {keptCount === 0 ? (
                "Nenhuma parcela fica, e o parcelamento sai da lista."
            ) : (
                <>
                    {strong(keptCount === 1 ? "1 parcela fica" : `${keptCount} parcelas ficam`)} no histórico
                    {partialCount > 0 &&
                        `, ${partialCount === 1 ? "1 delas paga em parte e só" : `${partialCount} delas pagas em parte e só`} com o valor já pago`}
                    .
                </>
            )}{" "}
            Não dá para desfazer.
        </>
    );
}

/** O resumo vem do servidor; `null` só enquanto o diálogo está fechado. */
export function closeInstallmentDialog(preview: InstallmentClosePreview | null): ConfirmDialogCopy {
    return {
        title: "Encerrar parcelamento",
        descriptionBefore: "Deseja encerrar ",
        descriptionAfter: <>? {preview && <CloseSummary {...preview} />}</>,
        confirmLabel: "Sim, encerrar",
        submittingLabel: "Encerrando...",
        icon: CircleSlash,
        tone: "destructive",
    };
}
