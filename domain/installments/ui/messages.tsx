import { Archive } from "lucide-react";
import type { ConfirmDialogCopy } from "@/components/confirm-dialog/types";

export const ARCHIVE_INSTALLMENT_MESSAGES = {
    successTitle: "Arquivamento validado (simulação)",
    successDescription: ({ name }: { name: string }) =>
        `"${name}" pronto para arquivamento no próximo ciclo de backend.`,
    successType: "info" as const,
    errorTitle: "Erro ao arquivar parcelamento",
};

export interface InstallmentArchiveCounts {
    keptCount: number;
    cancelledCount: number;
}

function Counts({ keptCount, cancelledCount }: InstallmentArchiveCounts) {
    return (
        <>
            <strong className="font-medium text-foreground">
                {keptCount}{" "}
                {keptCount === 1 ? "parcela consolidada será mantida" : "parcelas consolidadas serão mantidas"}
            </strong>{" "}
            no histórico e{" "}
            <strong className="font-medium text-foreground">
                {cancelledCount}{" "}
                {cancelledCount === 1 ? "parcela em aberto será cancelada" : "parcelas em aberto serão canceladas"}
            </strong>
        </>
    );
}

const BASE = {
    title: "Arquivar parcelamento",
    confirmLabel: "Sim, arquivar",
    submittingLabel: "Arquivando...",
    icon: Archive,
    tone: "destructive",
} as const;

export function archiveInstallmentDialog(counts: InstallmentArchiveCounts): ConfirmDialogCopy {
    return {
        ...BASE,
        descriptionBefore: "Tem certeza de que deseja arquivar ",
        descriptionAfter: (
            <>
                ? <Counts {...counts} />. Esta ação é irreversível e o parcelamento não poderá ser restaurado.
            </>
        ),
    };
}

/** Texto mais curto da gaveta mobile. */
export function archiveInstallmentDrawer(counts: InstallmentArchiveCounts): ConfirmDialogCopy {
    return {
        ...BASE,
        descriptionBefore: "Deseja arquivar ",
        descriptionAfter: (
            <>
                ? <Counts {...counts} />. Esta ação é irreversível e não pode ser desfeita.
            </>
        ),
    };
}
