"use client";

import { useCallback, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { toast } from "@/components/ui/toast";
import { formatMoney } from "@/lib/formatters";
import type { AdjustInstallmentValuesValues } from "@/features/adjust-installment-values/schemas/adjust-installment-values.schema";
import { adjustInstallmentValuesAction } from "@/features/adjust-installment-values/actions/adjust-installment-values.action";
import type {
    AdjustInstallmentValuesModalInput,
    AdjustInstallmentValuesModalProps,
} from "@/features/adjust-installment-values/view/types";

export function useAdjustInstallmentValuesModal(
    input: AdjustInstallmentValuesModalInput
): AdjustInstallmentValuesModalProps {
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

    const onSubmit = async (values: AdjustInstallmentValuesValues) => {
        const result = await adjustInstallmentValuesAction(
            { ...values, id: input.installment.id });
        if (!result.success) {
            toast.add({
                type: "error",
                title: "Erro ao ajustar valores e parcelas",
                description: result.error,
                priority: "high",
            });
            return;
        }

        const { totalInstallments, totalAmount, updatedCount, addedCount, cancelledCount } =
            result.data;
        const hasChanges = updatedCount + addedCount + cancelledCount > 0;
        const description = hasChanges
            ? `${totalInstallments}x • total ${formatMoney(totalAmount)}.`
            : "Nenhuma alteração foi necessária nas parcelas em aberto.";

        toast.add({
            type: "success",
            title: "Valores e parcelas atualizados",
            description,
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
