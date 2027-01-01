"use client";

import * as React from "react";
import { EntityAvatar } from "@/components/entity-avatar";
import { ProgressBar, toPercent } from "@/components/entity-drawer";
import { FieldLabel } from "@/components/ui/field";
import { CYCLE_AGREEMENT_TYPE_LABELS } from "@/domain/cycles/ui/themes/cycle-status";
import type { StepProps } from "@/domain/operations/ui/extension.types";
import { formatCivilDate, formatMoney } from "@/lib/formatters";
import { cn } from "@/lib/utils";
import { PaymentAmountInput } from "../../../components/payment-amount-input";
import { PaymentDateField } from "../../../components/payment-date-field";
import { PaymentSituation } from "../../../components/payment-situation";
import { useCyclePayment, type CyclePaymentForm } from "../../../hooks/use-cycle-payment";

const AMOUNT_BOX = "flex h-9 w-full items-center rounded-lg border px-3 font-mono text-lg font-medium tabular-nums";
const AMOUNT_INPUT = cn(AMOUNT_BOX, "border-input bg-transparent transition-colors focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50 dark:bg-input/30");

/** Desktop: o ciclo e o que o pagamento faz com ele de um lado; os campos do outro. */
export function PaymentStepDesktop(props: StepProps) {
    const payment = useCyclePayment(props);
    if (!payment) return null;

    return (
        <div className="grid grid-cols-2 gap-6">
            <CycleCard payment={payment} />
            <PaymentFields payment={payment} />
        </div>
    );
}

function CycleCard({ payment }: { payment: CyclePaymentForm }) {
    const { cycle, preview, wording, account, total, amount, isTotalFixed, state } = payment;
    const rows = [
        { label: "Vencimento", value: formatCivilDate(preview.dueDate) },
        { label: isTotalFixed ? wording.missing : "Previsto", value: preview.expected === 0 ? "Sem valor" : <span className="font-mono tabular-nums">{formatMoney(preview.expected)}</span> },
        { label: wording.account, value: account?.name ?? "Não selecionado" },
    ];

    return (
        <div className="flex min-w-0 flex-col rounded-xl border border-border/70 bg-card/60 px-4 pt-4 pb-1.5">
            <div className="flex min-w-0 items-center gap-3 pb-3.5">
                <EntityAvatar {...preview.agreement} />
                <div className="min-w-0">
                    <p className="truncate text-sm font-semibold">{preview.agreement.name}</p>
                    <p className="text-xs text-muted-foreground">{preview.parcel ?? CYCLE_AGREEMENT_TYPE_LABELS[cycle.type]}</p>
                </div>
            </div>
            <dl>
                {rows.map(({ label, value }) => (
                    <div key={label} className="flex justify-between gap-3 border-t border-border/60 py-2 text-[13px]">
                        <dt className="shrink-0 text-muted-foreground">{label}</dt>
                        <dd className="truncate font-medium">{value}</dd>
                    </div>
                ))}
            </dl>
            <div className="mt-auto pt-4">
                <div className="flex items-baseline justify-between gap-2 pb-2 font-mono tabular-nums">
                    <span className="text-[13px] font-semibold">{formatMoney(amount)}</span>
                    <span className="text-xs text-muted-foreground"><span className="font-sans">de</span> {formatMoney(total)}</span>
                </div>
                <ProgressBar percent={toPercent(amount, total)} tone={state === "EXCESS" ? "danger" : "success"} />
                <PaymentSituation {...payment} onSettleAll={payment.settleAll} onRaiseTotal={payment.raiseTotal} />
            </div>
        </div>
    );
}

function PaymentFields({ payment }: { payment: CyclePaymentForm }) {
    const id = React.useId();
    const { wording, total, amount, isTotalFixed, onCard, state, startsAtTotal } = payment;

    return (
        <div className="flex min-w-0 flex-col gap-3">
            <div className="flex flex-col gap-1">
                <FieldLabel htmlFor={`${id}-total`}>{isTotalFixed ? wording.missing : "Valor da conta"}</FieldLabel>
                {isTotalFixed ? (
                    <output id={`${id}-total`} className={cn(AMOUNT_BOX, "border-transparent bg-muted/50")}>{formatMoney(total)}</output>
                ) : (
                    <PaymentAmountInput id={`${id}-total`} value={total} onChange={payment.setTotal} autoFocus={startsAtTotal} className={AMOUNT_INPUT} />
                )}
            </div>
            <div className="flex flex-col gap-1">
                <FieldLabel htmlFor={`${id}-amount`}>{wording.now}</FieldLabel>
                {onCard ? (
                    <output id={`${id}-amount`} className={cn(AMOUNT_BOX, "border-transparent bg-muted/50")}>{formatMoney(amount)}</output>
                ) : (
                    <PaymentAmountInput
                        id={`${id}-amount`}
                        value={amount}
                        onChange={payment.setAmount}
                        autoFocus={!startsAtTotal}
                        aria-invalid={state === "EXCESS"}
                        className={cn(AMOUNT_INPUT, state === "EXCESS" && "border-destructive text-destructive")}
                    />
                )}
            </div>
            <PaymentDateField label={wording.dateTitle} value={payment.dueDate} onChange={payment.setDueDate} />
        </div>
    );
}
