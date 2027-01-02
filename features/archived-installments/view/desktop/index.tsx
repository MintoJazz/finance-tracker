"use client";

import { ConfirmDialogDesktop } from "@/components/confirm-dialog/desktop";
import { RESTORE_INSTALLMENT_DIALOG } from "@/domain/installments/ui/messages";
import { ArchivedInstallmentList } from "@/features/archived-installments/components/archived-installment-list";
import { EmptyArchivedInstallments } from "@/features/archived-installments/components/empty-archived-installments";
import type { ArchivedInstallmentsViewProps } from "../types";

export default function ArchivedInstallmentsViewDesktop({ list, restoreContext }: ArchivedInstallmentsViewProps) {
  return (
    <>
      {list.items.length > 0 ? <ArchivedInstallmentList {...list} /> : <EmptyArchivedInstallments />}
      <ConfirmDialogDesktop copy={RESTORE_INSTALLMENT_DIALOG} {...restoreContext} />
    </>
  );
}
