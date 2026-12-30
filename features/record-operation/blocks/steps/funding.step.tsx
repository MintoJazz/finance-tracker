"use client";

import * as React from "react";
import { MoneyInput } from "@/components/form";
import { defineStep, useWizard } from "@/components/wizard";
import type { PartialOperationDraft } from "@/domain/operations/models/operation-draft.schema";
import type { OperationOptions } from "@/domain/operations/models/operation-options.schema";
import { formatMoney } from "@/lib/formatters";
import { AccountPicker, accountSchema } from "./account.step";
import { amountSchema } from "./amount.step";

export const FUNDING_STEP_ID = "funding";

/** O valor numa linha, com o saldo ou o limite da conta escolhida à direita. */
function AmountField({ options, value, onChange, ...a11y }: { id?: string; "aria-invalid"?: boolean; options: OperationOptions; value?: number; onChange: (value: number | undefined) => void }) {
    const { data } = useWizard<PartialOperationDraft>();
    const account = options.accounts.find(({ id }) => id === data.base?.accountId);

    return (
        <div className="flex h-13 items-center gap-3 rounded-lg border border-input pr-3.5 transition-colors focus-within:border-ring focus-within:ring-3 focus-within:ring-ring/50 has-aria-invalid:border-destructive dark:bg-input/30">
            <MoneyInput {...a11y} value={value} onChange={onChange} className="h-full min-w-0 flex-1 bg-transparent px-3.5 font-mono text-xl font-bold tabular-nums" />
            {account && (
                <span className="flex shrink-0 flex-col items-end text-xs">
                    <span className="text-muted-foreground">{account.kind === "CREDIT" ? "Limite disponível" : "Saldo disponível"}</span>
                    <span className="font-mono font-semibold tabular-nums">{formatMoney(account.balance)}</span>
                </span>
            )}
        </div>
    );
}

/** Passo base do computador: de onde sai (ou onde entra) o dinheiro e quanto. */
export function fundingSteps(options: OperationOptions, isOptional: boolean) {
    const schema = accountSchema(isOptional).and(amountSchema);
    return [
        defineStep<typeof schema, PartialOperationDraft>({
            id: FUNDING_STEP_ID,
            title: "Meio de Pagamento e Valor",
            description: "Escolha o meio de pagamento e informe o valor da operação.",
            schema,
            fields: [
                {
                    name: "base.accountId",
                    label: "Meio de pagamento",
                    children: (_ctx, field) => <AccountPicker accounts={options.accounts} variant="grid" isOptional={isOptional} value={field.value as number | undefined} onChange={field.onChange} />,
                },
                {
                    name: "base.amount",
                    label: "Valor",
                    children: (_ctx, field) => <AmountField options={options} value={field.value as number | undefined} onChange={field.onChange} />,
                },
            ],
        }),
    ];
}
