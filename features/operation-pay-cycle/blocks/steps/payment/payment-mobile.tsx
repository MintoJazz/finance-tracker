"use client";

import * as React from "react";
import { Pencil } from "lucide-react";
import { EntityAvatar } from "@/components/entity-avatar";
import type { StepProps } from "@/domain/operations/ui/extension.types";
import { formatCivilDate, formatMoney } from "@/lib/formatters";
import { cn } from "@/lib/utils";
import { PaymentAmountInput } from "../../../components/payment-amount-input";
import { PaymentDateField } from "../../../components/payment-date-field";
import { PaymentSituation } from "../../../components/payment-situation";
import { useCyclePayment } from "../../../hooks/use-cycle-payment";

const BIG_AMOUNT = "h-9.5 w-full text-center font-mono text-3xl font-bold tabular-nums tracking-tight";

/**
 * Mobile, tela do valor: a conta, o que está sendo pago e o efeito no ciclo. Três linhas, para caber com
 * o teclado aberto numa tela de 640 px.
 */
export function PaymentAmountMobile(props: StepProps) {
    const id = React.useId();
    const payment = useCyclePayment(props);
    if (!payment) return null;
    const { preview, wording, account, total, amount, isTotalFixed, onCard, state } = payment;
    // Sem previsto não há parte a digitar antes de dizer de quanto é a conta.
    const startsAtTotal = !isTotalFixed && (onCard || preview.expected === 0);

    return (
        <div className="overflow-hidden rounded-xl border border-border/70 bg-card/60">
            <div className="flex h-11 items-center justify-between gap-3 px-3.5 focus-within:bg-muted/60">
                <label htmlFor={`${id}-total`} className="shrink-0 text-[13px] text-muted-foreground">{isTotalFixed ? wording.missing : "Valor da conta"}</label>
                {isTotalFixed ? (
                    <output id={`${id}-total`} className="font-mono text-[15px] font-semibold tabular-nums">{formatMoney(total)}</output>
                ) : (
                    <span className="flex h-full min-w-0 flex-1 items-center gap-2">
                        <PaymentAmountInput id={`${id}-total`} value={total} onChange={payment.setTotal} autoFocus={startsAtTotal} className="h-full w-full min-w-0 flex-1 bg-transparent text-right font-mono text-base font-semibold tabular-nums" />
                        <Pencil aria-hidden className="size-3.5 shrink-0 text-muted-foreground" />
                    </span>
                )}
            </div>
            <div className="flex flex-col items-center gap-1 border-t border-border/60 px-3.5 py-2">
                <label htmlFor={`${id}-amount`} className="max-w-full truncate text-xs text-muted-foreground">{onCard ? `${wording.now} no ${account?.name ?? "cartão"}` : `${wording.now}: ${preview.agreement.name}`}</label>
                {onCard ? (
                    <output id={`${id}-amount`} className={BIG_AMOUNT}>{formatMoney(amount)}</output>
                ) : (
                    <PaymentAmountInput
                        id={`${id}-amount`}
                        value={amount}
                        onChange={payment.setAmount}
                        autoFocus={!startsAtTotal}
                        aria-invalid={state === "EXCESS"}
                        className={cn(BIG_AMOUNT, "bg-transparent", state === "EXCESS" && "text-destructive")}
                    />
                )}
            </div>
            <PaymentSituation {...payment} onSettleAll={payment.settleAll} onRaiseTotal={payment.raiseTotal} className="border-t border-border/60 px-3.5" />
        </div>
    );
}

/** Mobile, tela da data: de qual ciclo se trata e o dia. Nada recebe foco sozinho, para o teclado só abrir se for usado. */
export function PaymentDateMobile(props: StepProps) {
    const payment = useCyclePayment(props);
    if (!payment) return null;
    const { preview, wording, isTotalFixed, dueDate, setDueDate } = payment;

    return (
        <div className="flex flex-col gap-2.5">
            <div className="flex h-13 items-center gap-2.5 rounded-xl border border-border/60 bg-card/60 px-3">
                <EntityAvatar {...preview.agreement} />
                <div className="min-w-0 flex-1">
                    <p className="truncate text-sm font-semibold">{preview.agreement.name}</p>
                    <p className="text-xs text-muted-foreground">Vence {formatCivilDate(preview.dueDate)}</p>
                </div>
                <div className="shrink-0 text-right">
                    <p className="font-mono text-sm font-semibold tabular-nums">{formatMoney(preview.expected)}</p>
                    <p className="text-xs text-muted-foreground">{isTotalFixed ? wording.missing : "Previsto"}</p>
                </div>
            </div>
            <PaymentDateField label={wording.dateQuestion} value={dueDate} onChange={setDueDate} className="h-10" />
        </div>
    );
}
