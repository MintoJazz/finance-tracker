"use client";

import { useCallback, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { toast } from "@/components/ui/toast";
import type { ChangeInstallmentCategoryValues } from "@/features/change-installment-category/schemas/change-installment-category.schema";
import { changeInstallmentCategoryAction } from "@/features/change-installment-category/actions/change-installment-category.action";
import type {
    ChangeInstallmentCategoryModalInput,
    ChangeInstallmentCategoryModalProps,
} from "@/features/change-installment-category/view/types";

export function useChangeInstallmentCategoryModal(
    input: ChangeInstallmentCategoryModalInput
): ChangeInstallmentCategoryModalProps {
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

    const onSubmit = async (values: ChangeInstallmentCategoryValues) => {
        const result = await changeInstallmentCategoryAction(
            { ...values, id: input.installment.id });
        if (!result.success) {
            toast.add({
                type: "error",
                title: "Erro ao trocar categoria",
                description: result.error,
                priority: "high",
            });
            return;
        }

        const scopeLabel =
            result.data.scope === "ALL"
                ? "todo o parcelamento"
                : "as parcelas em aberto";
        toast.add({
            type: "success",
            title: "Categoria atualizada",
            description: `Reclassificação aplicada em ${scopeLabel}.`,
        });
        onClose();
    };

    return {
        isOpen,
        installment: input.installment,
        options: input.options,
        onSubmit,
        onClose,
        onOpenChangeComplete,
    };
}
