"use client";

import { useCallback } from "react";
import { updateInstallmentNameAction } from "@/features/update-installment/actions/update-installment-name.action";
import type {
    UpdateInstallmentNameResult,
    UpdateInstallmentNameValues,
} from "@/features/update-installment/schemas/update-installment-name.schema";
import type { EditInstallmentModalInput, EditInstallmentModalProps } from "@/features/update-installment/view/types";
import { useRouteFormModal } from "@/hooks/use-route-form-modal";

const messages = { successTitle: "Nome atualizado", errorTitle: "Erro ao editar nome" };

const describeSuccess = (_data: UpdateInstallmentNameValues, { name, updatedEntriesCount }: UpdateInstallmentNameResult) =>
    updatedEntriesCount > 0
        ? `"${name}" salvo e sincronizado em ${updatedEntriesCount} ${updatedEntriesCount === 1 ? "lançamento" : "lançamentos"}.`
        : `Nome alterado para "${name}".`;

export function useUpdateInstallment({ installment }: EditInstallmentModalInput, { closeTo }: { closeTo?: string } = {}): EditInstallmentModalProps {
    const persist = useCallback(
        (values: UpdateInstallmentNameValues) => updateInstallmentNameAction({ ...values, id: installment.id }),
        [installment.id],
    );
    const modal = useRouteFormModal<UpdateInstallmentNameValues, UpdateInstallmentNameResult>({ persist, messages, describeSuccess, closeTo });

    return { ...modal, installment };
}
