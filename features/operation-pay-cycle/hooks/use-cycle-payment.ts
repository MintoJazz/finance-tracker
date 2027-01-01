"use client";

import * as React from "react";
import { changeBillTotal, resolvePaymentState } from "@/domain/cycles/core/cycle-payment-amounts";
import type { StepProps } from "@/domain/operations/ui/extension.types";
import { paymentWording } from "../payment-wording";

/** O pagamento como as telas dele leem e escrevem: a conta fica na fatia da base liquidar; o pago e a data, na base. */
export function useCyclePayment({ draft, options, setBase, setKindSlice }: StepProps) {
    const { base, nature } = draft;
    const slice = draft.kind?.key === "PAY_CYCLE" ? draft.kind.slice : undefined;
    const total = slice?.total ?? 0;
    const amount = base?.amount ?? 0;
    const onCard = base?.accountKind === "CREDIT";

    // A parte digitada fica mesmo que a conta passe pelo mesmo valor enquanto é digitada.
    const [typedPart, setTypedPart] = React.useState(() => (amount === total ? null : amount));
    const part = typedPart === amount ? typedPart : null;

    // Quem digitou uma parte e depois trocou para o cartão volta ao valor inteiro.
    const payWhole = React.useEffectEvent(() => setBase({ amount: total }));
    React.useEffect(() => {
        if (onCard && amount !== total) payWhole();
    }, [onCard, amount, total]);

    if (!slice) return null;

    const setTotal = (next: number) => {
        setKindSlice({ total: next });
        if (part === null || onCard) setBase({ amount: changeBillTotal({ total, amount }, next, onCard).amount });
    };
    const settleAll = () => {
        setTypedPart(null);
        setBase({ amount: total });
    };

    return {
        /** O acordo ainda não tem categoria. */
        needsCategory: slice.needsCategory,
        preview: slice.preview,
        wording: paymentWording(nature),
        account: options.accounts.find(({ id }) => id === base?.accountId),
        dueDate: base?.dueDate,
        total,
        amount,
        /** O que foi digitado para pagar agora; `null` enquanto vale a conta inteira. */
        part,
        onCard,
        /** O ciclo já lançado tem o valor da conta no razão. */
        isTotalFixed: slice.remaining > 0,
        /** Sem previsto, ou no cartão, não há parte a digitar antes de dizer de quanto é a conta. */
        startsAtTotal: slice.remaining === 0 && (onCard || slice.preview.expected === 0),
        state: resolvePaymentState({ total, amount }, onCard),
        setTotal,
        setAmount: (next: number) => {
            setTypedPart(next === total ? null : next);
            setBase({ amount: next });
        },
        /** Como opcional: sem parte, paga tudo. */
        setPart: (next: number) => {
            if (next <= 0) return settleAll();
            setTypedPart(next);
            setBase({ amount: next });
        },
        settleAll,
        /** A conta sobe até o que foi pago. */
        raiseTotal: () => {
            setTypedPart(null);
            setKindSlice({ total: amount });
        },
        setDueDate: (next: string) => setBase({ dueDate: next }),
    };
}

export type CyclePaymentForm = NonNullable<ReturnType<typeof useCyclePayment>>;
