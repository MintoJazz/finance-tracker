"use client";

import type { z } from "zod";
import { MONEY_INPUT_CLASS, MoneyInput } from "@/components/form";
import { defineStep, useWizard } from "@/components/wizard";
import { resetDependents } from "@/domain/operations/core/base-parts";
import { INTENT_RULES } from "@/domain/operations/core/intents";
import type { PartialOperationDraft } from "@/domain/operations/models/operation-draft.schema";
import type { OperationOptions } from "@/domain/operations/models/operation-options.schema";
import { accountFieldTexts, AccountLabel, ACCOUNT_FIELD_CLASS } from "@/domain/operations/ui/components/account-label";
import { PaymentMethodSelect } from "@/domain/operations/ui/components/payment-method-picker";
import { formatMoney } from "@/lib/formatters";
import type { FormFieldItem } from "@/types/form.types";
import { accountSchema, useAvailableAccounts } from "./account.step";
import { amountSchema } from "./amount.step";

const fullSchema = accountSchema.and(amountSchema);
type Values = z.infer<typeof fullSchema>;

function FundingLabel({ options }: { options: OperationOptions }) {
    const { data } = useWizard<PartialOperationDraft>();
    return <AccountLabel isIncome={data.nature === "RECEIVE"} account={options.accounts.find(({ id }) => id === data.base?.accountId)} />;
}

interface AccountSelectProps {
    id?: string;
    "aria-invalid"?: boolean;
    options: OperationOptions;
    onChange: (id: number | null) => void;
}

function AccountSelect({ options, onChange, ...a11y }: AccountSelectProps) {
    const { data, update } = useWizard<PartialOperationDraft>();
    const available = useAvailableAccounts(options.accounts);
    const { accountId, accountKind } = data.base ?? {};

    return (
        <PaymentMethodSelect
            {...a11y}
            accounts={available}
            {...accountFieldTexts(data.nature === "RECEIVE")}
            value={accountId && accountKind ? { id: accountId, kind: accountKind } : null}
            onChange={(method) => {
                onChange(method?.id ?? null);
                update({
                    base: { accountId: method?.id ?? null, accountKind: method?.kind ?? null },
                    ...(method?.id !== accountId && { intents: resetDependents(data, "account", INTENT_RULES) }),
                });
            }}
        />
    );
}

const amountField: FormFieldItem<Values> = {
    name: "base.amount",
    label: "Valor",
    children: (_ctx, field) => <MoneyInput value={field.value as number | undefined} onChange={field.onChange} className={MONEY_INPUT_CLASS} />,
};

const accountField = (options: OperationOptions): FormFieldItem<Values> => ({
    name: "base.accountId",
    label: <FundingLabel options={options} />,
    className: ACCOUNT_FIELD_CLASS,
    children: (_ctx, field) => <AccountSelect options={options} onChange={field.onChange} />,
});

/** Computador, segunda etapa: quanto e com que. Fica só o que é exigido. */
export function fundingSteps(options: OperationOptions, asks: { amount: boolean; account: boolean }) {
    const schema = (asks.amount && asks.account ? fullSchema : asks.amount ? amountSchema : accountSchema) as typeof fullSchema;
    return [
        {
            ...defineStep<typeof fullSchema, PartialOperationDraft>({
                id: "funding",
                title: "Pagamento",
                schema,
                fields: [...(asks.amount ? [amountField] : []), ...(asks.account ? [accountField(options)] : [])],
            }),
            summary: ({ base }: Partial<PartialOperationDraft>) =>
                [asks.amount && formatMoney(base?.amount ?? 0), asks.account && options.accounts.find(({ id }) => id === base?.accountId)?.name].filter(Boolean).join(", "),
        },
    ];
}
