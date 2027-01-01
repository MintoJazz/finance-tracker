"use client";

import { useCallback, useMemo } from "react";
import { acceptsAccount } from "@/domain/operations/core/base-parts";
import { translateIconSearchAction } from "@/features/icon-search/actions/translate-icon-search.action";
import { useRouteFormModal } from "@/hooks/use-route-form-modal";
import { updateOneTimeAction } from "../actions/update-one-time.action";
import { buildOneTimeDesktopSteps, buildOneTimeMobileSteps, type OneTimeStepsInput } from "../blocks/steps";
import type { EditOneTimeFormValues } from "../schemas/update-one-time.schema";
import type { EditOneTimeModalInput, EditOneTimeModalProps } from "../view/types";

const TITLES = { PAY: "Editar conta a pagar", RECEIVE: "Editar conta a receber" } as const;

const messages = ({ description }: EditOneTimeFormValues) => ({
    successTitle: "Lançamento atualizado",
    successDescription: `O lançamento "${description}" foi atualizado.`,
    errorTitle: "Erro ao editar o lançamento",
});

function useEditOneTime({ id, oneTime, options }: EditOneTimeModalInput) {
    const { name, nature, categoryId, account, state } = oneTime;
    const { amount, dueDate, paid, isSettled } = state;
    const canDropAmount = state.accrualId === null;
    const title = TITLES[nature];

    const accounts = useMemo(() => options.accounts.filter(({ kind }) => acceptsAccount({ nature }, kind, [])), [options.accounts, nature]);
    const stepsInput = useMemo<OneTimeStepsInput>(() => ({ title, options: { ...options, accounts }, paid, isSettled, canDropAmount }), [title, options, accounts, paid, isSettled, canDropAmount]);

    const persist = useCallback(
        ({ description, hasAmount, amount, dueDate, hasPaymentMethod, accountId, ...classification }: EditOneTimeFormValues) => {
            const chosen = hasPaymentMethod && accounts.find((option) => option.id === accountId);
            return updateOneTimeAction({
                ...classification,
                id,
                description,
                terms: isSettled ? null : { amount: hasAmount ? amount : null, dueDate, account: chosen ? { id: chosen.id, kind: chosen.kind } : null },
            });
        },
        [id, accounts, isSettled],
    );
    const modal = useRouteFormModal<EditOneTimeFormValues>({ persist, messages });

    const initialData = useMemo<EditOneTimeFormValues>(
        () => {
            const suggested = accounts.find((option) => option.id === account?.id);
            return {
            description: name,
            dueDate,
            hasAmount: amount !== null,
            amount: amount ?? 0,
            hasCategory: categoryId !== null,
            // A categoria só filtra a lista; a carteira arquivada deixa de vir marcada, como ao pagar.
            categoryId: options.subcategories.find((option) => option.id === categoryId)?.parentId ?? null,
            subcategoryId: categoryId,
            newCategory: null,
            newSubcategory: null,
            hasPaymentMethod: suggested !== undefined,
            accountId: suggested?.id ?? null,
            };
        },
        [name, dueDate, amount, options.subcategories, categoryId, accounts, account],
    );
    return { modalProps: { ...modal, title, initialData, canDropAmount }, stepsInput };
}

export function useEditOneTimeDesktop(input: EditOneTimeModalInput): EditOneTimeModalProps {
    const { modalProps, stepsInput } = useEditOneTime(input);
    const steps = useMemo(() => buildOneTimeDesktopSteps(stepsInput, translateIconSearchAction), [stepsInput]);
    return { ...modalProps, steps };
}

export function useEditOneTimeMobile(input: EditOneTimeModalInput): EditOneTimeModalProps {
    const { modalProps, stepsInput } = useEditOneTime(input);
    const steps = useMemo(() => buildOneTimeMobileSteps(stepsInput, translateIconSearchAction), [stepsInput]);
    return { ...modalProps, steps };
}
