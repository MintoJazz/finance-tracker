"use client";

import { useCallback } from "react";
import { updateInstallmentAction } from "@/features/update-installment/actions/update-installment.action";
import type {
    UpdateInstallmentResult,
    UpdateInstallmentValues,
} from "@/features/update-installment/schemas/update-installment.schema";
import type { EditInstallmentModalInput, EditInstallmentModalProps } from "@/features/update-installment/view/types";
import { useRouteFormModal } from "@/hooks/use-route-form-modal";

const messages = { successTitle: "Parcelamento atualizado", errorTitle: "Erro ao editar parcelamento" };

const describeSuccess = (_data: UpdateInstallmentValues, { name, updatedEntriesCount }: UpdateInstallmentResult) =>
    updatedEntriesCount > 0
        ? `"${name}" salvo e sincronizado em ${updatedEntriesCount} ${updatedEntriesCount === 1 ? "lançamento" : "lançamentos"}.`
        : `O parcelamento "${name}" foi atualizado.`;

export function useUpdateInstallment({ installment, wallets }: EditInstallmentModalInput, { closeTo }: { closeTo?: string } = {}): EditInstallmentModalProps {
    const persist = useCallback(
        (values: UpdateInstallmentValues) => updateInstallmentAction({ ...values, id: installment.id }),
        [installment.id],
    );
    const modal = useRouteFormModal<UpdateInstallmentValues, UpdateInstallmentResult>({ persist, messages, describeSuccess, closeTo });

    return { ...modal, installment, wallets };
}
