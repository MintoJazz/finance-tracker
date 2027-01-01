"use client";

import * as React from "react";
import { CircleDollarSign } from "lucide-react";
import { useFormContext } from "react-hook-form";
import { MONEY_INPUT_CLASS, VerticalLayout } from "@/components/form";
import { OptionRows, ROW_INPUT_CLASS, TypedOptionRow } from "@/components/option-rows";
import { CategorySelect } from "@/domain/categories/ui/blocks/category-selection";
import { acceptsAccount } from "@/domain/operations/core/base-parts";
import { INTENT_RULES } from "@/domain/operations/core/intents";
import type { PartialOperationDraft } from "@/domain/operations/models/operation-draft.schema";
import { accountFieldTexts, AccountLabel, ACCOUNT_FIELD_CLASS } from "@/domain/operations/ui/components/account-label";
import { PaymentMethodSelect } from "@/domain/operations/ui/components/payment-method-picker";
import type { StepProps } from "@/domain/operations/ui/extension.types";
import { formatMoney } from "@/lib/formatters";
import { cn } from "@/lib/utils";
import { CycleHeader } from "../../../components/cycle-header";
import { PaymentAmountInput } from "../../../components/payment-amount-input";
import { PaymentDateField } from "../../../components/payment-date-field";
import { PaymentSituation } from "../../../components/payment-situation";
import { useCyclePayment } from "../../../hooks/use-cycle-payment";

const FIXED_AMOUNT = cn(MONEY_INPUT_CLASS, "flex items-center border-transparent bg-muted/50");

/**
 * Desktop: uma etapa só, em uma coluna. A conta inteira é o comum: pagar só uma parte é opcional, e não existe
 * no cartão. A categoria, só no acordo que não tem uma.
 */
export function PaymentStepDesktop(props: StepProps) {
    const id = React.useId();
    const payment = useCyclePayment(props);
    const { errors } = useFormContext<PartialOperationDraft>().formState;
    if (!payment) return null;

    const { draft, options, setBase } = props;
    const { wording, account, total, part, isTotalFixed, onCard, state, startsAtTotal } = payment;
    const isIncome = draft.nature === "RECEIVE";

    return (
        <div className="flex min-w-0 flex-col gap-2">
            <CycleHeader preview={payment.preview} missingLabel={payment.isTotalFixed ? payment.wording.missing : null} />
            <VerticalLayout id={`${id}-account`} label={<AccountLabel isIncome={isIncome} account={account} />} error={errors.base?.accountId} className={ACCOUNT_FIELD_CLASS}>
                <PaymentMethodSelect
                    id={`${id}-account`}
                    aria-invalid={!!errors.base?.accountId}
                    accounts={options.accounts.filter(({ kind }) => acceptsAccount(draft, kind, INTENT_RULES))}
                    {...accountFieldTexts(isIncome)}
                    value={account ? { id: account.id, kind: account.kind } : null}
                    onChange={(method) => setBase({ accountId: method?.id ?? null, accountKind: method?.kind ?? null })}
                />
            </VerticalLayout>
            <VerticalLayout id={`${id}-total`} label={isTotalFixed ? wording.missing : "Valor da conta"}>
                {isTotalFixed ? (
                    <output id={`${id}-total`} className={FIXED_AMOUNT}>{formatMoney(total)}</output>
                ) : (
                    <PaymentAmountInput id={`${id}-total`} value={total} onChange={payment.setTotal} data-initial-focus={startsAtTotal || undefined} className={MONEY_INPUT_CLASS} />
                )}
            </VerticalLayout>
            <PaymentDateField label={wording.dateTitle} value={payment.dueDate} onChange={payment.setDueDate} />
            {payment.needsCategory && (
                <VerticalLayout id={`${id}-category`} label="Categoria" error={errors.subcategoryId}>
                    <CategorySelect id={`${id}-category`} aria-invalid={!!errors.subcategoryId} options={options} searchTokens={props.searchTokens} />
                </VerticalLayout>
            )}
            <div>
                <OptionRows>
                    {!onCard && (
                        <TypedOptionRow icon={CircleDollarSign} label={wording.now} value={part === null ? null : formatMoney(part)} fallback={wording.settleAll} onClear={payment.settleAll}>
                            {(inputId) => <PaymentAmountInput id={inputId} value={part ?? 0} onChange={payment.setPart} aria-invalid={state === "EXCESS"} className={ROW_INPUT_CLASS} />}
                        </TypedOptionRow>
                    )}
                    {props.intentRows.map(({ key, Row }) => (
                        <Row key={key} {...props} />
                    ))}
                </OptionRows>
                <PaymentSituation {...payment} onSettleAll={payment.settleAll} onRaiseTotal={payment.raiseTotal} className="h-9" />
            </div>
        </div>
    );
}
