"use client";

import { useCallback, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { toast } from "@/components/ui/toast";
import type { AdjustMonthlyDueDayValues } from "@/features/adjust-installment-deadlines/schemas/adjust-installment-deadlines.schema";
import { adjustInstallmentDeadlinesAction } from "@/features/adjust-installment-deadlines/actions/adjust-installment-deadlines.action";
import type {
    AdjustInstallmentDeadlinesModalInput,
    AdjustInstallmentDeadlinesModalProps,
} from "@/features/adjust-installment-deadlines/view/types";

export function useAdjustInstallmentDeadlinesModal(
    input: AdjustInstallmentDeadlinesModalInput
): AdjustInstallmentDeadlinesModalProps {
    const router = useRouter();
    const [isOpen, setIsOpen] = useState(true);
    const hasNavigatedRef = useRef(false);

    const navigateBack = useCallback(() => {
        if (!hasNavigatedRef.current) {
            hasNavigatedRef.current = true;
            router.back();
        }
    }, [router]);

    const onClose = useCallback(() => {
        setIsOpen(false);
        setTimeout(navigateBack, 300);
    }, [navigateBack]);

    const onOpenChangeComplete = useCallback(
        (open: boolean) => {
            if (!open) navigateBack();
        },
        [navigateBack]
    );

    const onSubmit = async (values: AdjustMonthlyDueDayValues) => {
        const result = await adjustInstallmentDeadlinesAction(
            { id: input.installment.id, dueDay: values.dueDay });
        if (!result.success) {
            toast.add({
                type: "error",
                title: "Erro ao ajustar vencimento",
                description: result.error,
                priority: "high",
            });
            return;
        }

        const { dueDay, affectedCount } = result.data;
        toast.add({
            type: "success",
            title: "Dia de vencimento atualizado",
            description: `Novo vencimento todo dia ${dueDay} para ${affectedCount} ${
                affectedCount === 1 ? "parcela em aberto" : "parcelas em aberto"
            }.`,
        });
        onClose();
    };

    return {
        isOpen,
        installment: input.installment,
        onSubmit,
        onClose,
        onOpenChangeComplete,
    };
}
