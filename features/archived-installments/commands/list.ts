import { ArchiveRestore } from "lucide-react";
import type { InstallmentSummary } from "@/domain/installments/models/installment.schema";
import type { Action } from "@/types/actions.types";

export interface ArchivedInstallmentListContext {
    onRestore: (installment: InstallmentSummary) => void;
}

type ArchivedInstallmentCommandContext = ArchivedInstallmentListContext & { item: InstallmentSummary };

export const ARCHIVED_INSTALLMENT_COMMANDS: Action<ArchivedInstallmentCommandContext>[] = [
    {
        id: "restore",
        label: "Desarquivar",
        icon: ArchiveRestore,
        onClick: (ctx) => ctx.onRestore(ctx.item),
    },
];
