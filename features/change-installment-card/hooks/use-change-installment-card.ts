"use client";

import { useCallback } from "react";
import { changeInstallmentCardAction } from "@/features/change-installment-card/actions/change-installment-card.action";
import type {
    ChangeInstallmentCardResult,
    ChangeInstallmentCardValues,
} from "@/features/change-installment-card/schemas/change-installment-card.schema";
import type {
    ChangeInstallmentCardModalInput,
    ChangeInstallmentCardModalProps,
} from "@/features/change-installment-card/view/types";
import { useRouteFormModal } from "@/hooks/use-route-form-modal";

const messages = { successTitle: "Cartão atualizado", errorTitle: "Erro ao trocar cartão" };

export function useChangeInstallmentCard({
    installment,
    cards,
}: ChangeInstallmentCardModalInput, { closeTo }: { closeTo?: string } = {}): ChangeInstallmentCardModalProps {
    const persist = useCallback(
        (values: ChangeInstallmentCardValues) => changeInstallmentCardAction({ ...values, id: installment.id }),
        [installment.id],
    );
    const describeSuccess = useCallback(
        (_values: ChangeInstallmentCardValues, { cardId, updatedEntriesCount: count }: ChangeInstallmentCardResult) => {
            const cardName = cards.find((card) => card.id === cardId)?.name ?? "selecionado";
            if (count === 0) return `As parcelas em aberto já estavam vinculadas ao cartão ${cardName}.`;
            if (count === 1) return `1 parcela em fatura aberta foi transferida para o cartão ${cardName}.`;
            return `${count} parcelas em faturas abertas foram transferidas para o cartão ${cardName}.`;
        },
        [cards],
    );
    const modal = useRouteFormModal<ChangeInstallmentCardValues, ChangeInstallmentCardResult>({ persist, messages, describeSuccess, closeTo });

    return { ...modal, installment, cards };
}
