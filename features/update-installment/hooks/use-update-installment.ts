"use client";

import { useCallback, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { toast } from "@/components/ui/toast";
import type { UpdateInstallmentNameValues } from "@/features/update-installment/schemas/update-installment-name.schema";
import { updateInstallmentNameAction } from "@/features/update-installment/actions/update-installment-name.action";
import type {
    EditInstallmentModalInput,
    EditInstallmentModalProps,
} from "@/features/update-installment/view/types";

export function useEditInstallmentModal(
    input: EditInstallmentModalInput
): EditInstallmentModalProps {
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

    const onSubmit = async (values: UpdateInstallmentNameValues) => {
        const result = await updateInstallmentNameAction(
            { ...values, id: input.installment.id });
        if (!result.success) {
            toast.add({
                type: "error",
                title: "Erro ao editar nome",
                description: result.error,
                priority: "high",
            });
            return;
        }

        toast.add({
            type: "success",
            title: "Nome atualizado",
            description:
                result.data.updatedEntriesCount > 0
                    ? `"${result.data.name}" salvo e sincronizado em ${result.data.updatedEntriesCount} ${
                          result.data.updatedEntriesCount === 1
                              ? "lançamento"
                              : "lançamentos"
                      }.`
                    : `Nome alterado para "${result.data.name}".`,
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
