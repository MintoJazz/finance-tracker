"use client";

import { useRouter } from "next/navigation";
import { useCallback, useMemo, useState } from "react";
import { planInstallmentArchive } from "@/domain/installments/core/installment-archive-plan";
import type { InstallmentSummary } from "@/domain/installments/models/installment.schema";
import { ARCHIVE_INSTALLMENT_MESSAGES } from "@/domain/installments/ui/messages";
import { archiveInstallmentAction } from "@/features/archive-installment/actions/archive-installment.action";
import type {
    InstallmentListCommandContext,
    InstallmentsOverviewCommandContext,
} from "@/features/installments-overview/commands/types";
import { useConfirmAction } from "@/hooks/use-confirm-action";
import { useModalHref } from "@/hooks/use-modal-href";
import { installmentHref } from "@/lib/routes";
import { useInstallmentFilters } from "./use-installment-filters";

const archive = (installment: InstallmentSummary) => archiveInstallmentAction({ id: installment.id });

/** O que desktop e mobile têm em comum: filtros na URL, comandos e confirmação de arquivar. */
export function useInstallmentsOverview() {
    const router = useRouter();
    const modalHref = useModalHref();
    const filterContext = useInstallmentFilters();
    const [archiveTarget, setArchiveTarget] = useState<InstallmentSummary | null>(null);

    const { context: archiveContext, open } = useConfirmAction<InstallmentSummary>({
        action: archive,
        messages: ARCHIVE_INSTALLMENT_MESSAGES,
    });

    const onArchive = useCallback(
        (installment: InstallmentSummary) => {
            setArchiveTarget(installment);
            open(installment);
        },
        [open],
    );

    const archiveCounts = useMemo(
        () => (archiveTarget ? planInstallmentArchive(archiveTarget) : { keptCount: 0, cancelledCount: 0 }),
        [archiveTarget],
    );

    const commandContext = useMemo<InstallmentsOverviewCommandContext>(
        () => ({ createHref: modalHref("/installments/create") }),
        [modalHref],
    );

    const listCommandContext = useMemo<InstallmentListCommandContext>(() => {
        const href = (installment: InstallmentSummary, operation: string) =>
            modalHref(`${installmentHref(installment.id)}/${operation}`);

        return {
            onView: (installment) => router.push(installmentHref(installment.id)),
            editHref: (installment) => href(installment, "edit"),
            changeCategoryHref: (installment) => href(installment, "change-category"),
            adjustValuesHref: (installment) => href(installment, "adjust-values"),
            adjustDeadlinesHref: (installment) => href(installment, "adjust-deadlines"),
            changeCardHref: (installment) => href(installment, "change-card"),
            onArchive,
        };
    }, [router, modalHref, onArchive]);

    return { list: { context: listCommandContext, filterContext }, commandContext, archiveContext, archiveCounts };
}

export type InstallmentsOverviewBase = ReturnType<typeof useInstallmentsOverview>;
