"use client";

import { useCallback } from "react";
import { changeInstallmentCategoryAction } from "@/features/change-installment-category/actions/change-installment-category.action";
import type {
    ChangeInstallmentCategoryResult,
    ChangeInstallmentCategoryValues,
} from "@/features/change-installment-category/schemas/change-installment-category.schema";
import type {
    ChangeInstallmentCategoryModalInput,
    ChangeInstallmentCategoryModalProps,
} from "@/features/change-installment-category/view/types";
import { useRouteFormModal } from "@/hooks/use-route-form-modal";

const messages = { successTitle: "Categoria atualizada", errorTitle: "Erro ao trocar categoria" };

const describeSuccess = (_values: ChangeInstallmentCategoryValues, { scope }: ChangeInstallmentCategoryResult) =>
    `Reclassificação aplicada em ${scope === "ALL" ? "todo o parcelamento" : "as parcelas em aberto"}.`;

export function useChangeInstallmentCategory({
    installment,
    options,
}: ChangeInstallmentCategoryModalInput, { closeTo }: { closeTo?: string } = {}): ChangeInstallmentCategoryModalProps {
    const persist = useCallback(
        (values: ChangeInstallmentCategoryValues) => changeInstallmentCategoryAction({ ...values, id: installment.id }),
        [installment.id],
    );
    const modal = useRouteFormModal<ChangeInstallmentCategoryValues, ChangeInstallmentCategoryResult>({
        persist,
        messages,
        describeSuccess, closeTo,
    });

    return { ...modal, installment, options };
}
