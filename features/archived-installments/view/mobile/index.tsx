"use client";

import { ConfirmDialogMobile } from "@/components/confirm-dialog/mobile";
import { Card } from "@/components/ui/card";
import { InstallmentMobileList } from "@/domain/installments/ui/blocks/installment-mobile-list";
import { RESTORE_INSTALLMENT_DIALOG } from "@/domain/installments/ui/messages";
import { ARCHIVED_INSTALLMENT_COMMANDS } from "@/features/archived-installments/commands/list";
import { EmptyArchivedInstallments } from "@/features/archived-installments/components/empty-archived-installments";
import type { ArchivedInstallmentsViewProps } from "../types";

export default function ArchivedInstallmentsViewMobile({ list, restoreContext }: ArchivedInstallmentsViewProps) {
    return (
        <>
            <InstallmentMobileList
                {...list}
                actions={ARCHIVED_INSTALLMENT_COMMANDS}
                empty={<EmptyArchivedInstallments />}
                wrap={(rows) => <Card className="overflow-hidden p-0">{rows}</Card>}
            />
            <ConfirmDialogMobile copy={RESTORE_INSTALLMENT_DIALOG} {...restoreContext} />
        </>
    );
}
