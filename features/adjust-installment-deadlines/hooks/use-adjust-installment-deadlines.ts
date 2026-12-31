"use client";

import { useCallback } from "react";
import { adjustInstallmentDeadlinesAction } from "@/features/adjust-installment-deadlines/actions/adjust-installment-deadlines.action";
import type {
    AdjustInstallmentDeadlinesResult,
    AdjustMonthlyDueDayValues,
} from "@/features/adjust-installment-deadlines/schemas/adjust-installment-deadlines.schema";
import type {
    AdjustInstallmentDeadlinesModalInput,
    AdjustInstallmentDeadlinesModalProps,
} from "@/features/adjust-installment-deadlines/view/types";
import { useRouteFormModal } from "@/hooks/use-route-form-modal";

const messages = { successTitle: "Dia de vencimento atualizado", errorTitle: "Erro ao ajustar vencimento" };

const describeSuccess = (_data: AdjustMonthlyDueDayValues, { dueDay, affectedCount }: AdjustInstallmentDeadlinesResult) =>
    `Novo vencimento todo dia ${dueDay} para ${affectedCount} ${affectedCount === 1 ? "parcela em aberto" : "parcelas em aberto"}.`;

export function useAdjustInstallmentDeadlines({
    installment,
}: AdjustInstallmentDeadlinesModalInput, { closeTo }: { closeTo?: string } = {}): AdjustInstallmentDeadlinesModalProps {
    const persist = useCallback(
        (values: AdjustMonthlyDueDayValues) => adjustInstallmentDeadlinesAction({ id: installment.id, dueDay: values.dueDay }),
        [installment.id],
    );
    const modal = useRouteFormModal<AdjustMonthlyDueDayValues, AdjustInstallmentDeadlinesResult>({ persist, messages, describeSuccess, closeTo });

    return { ...modal, installment };
}
