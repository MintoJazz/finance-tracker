"use client";

import * as React from "react";
import type { z } from "zod";
import { MoneyInput } from "@/components/form";
import { defineStep } from "@/components/wizard";
import type { PartialOperationDraft } from "@/domain/operations/models/operation-draft.schema";
import type { OperationOptions } from "@/domain/operations/models/operation-options.schema";
import { formatMoney } from "@/lib/formatters";
import type { FormFieldItem } from "@/types/form.types";
import { AccountPicker, accountSchema, useChosenAccount } from "./account.step";
import { amountSchema } from "./amount.step";

export const FUNDING_STEP_ID = "funding";

/** O valor numa linha, com o saldo ou o limite da conta escolhida à direita. */
function AmountField({ options, value, onChange, ...a11y }: { id?: string; "aria-invalid"?: boolean; options: OperationOptions; value?: number; onChange: (value: number | undefined) => void }) {
    const account = useChosenAccount(options);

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

const fullSchema = accountSchema.and(amountSchema);

const accountField = (options: OperationOptions): FormFieldItem<z.infer<typeof fullSchema>> => ({
    name: "base.accountId",
    label: "Meio de pagamento",
    children: (_ctx, field) => <AccountPicker accounts={options.accounts} variant="grid" value={field.value as number | undefined} onChange={field.onChange} />,
});

/** Passo base do computador: de onde sai (ou onde entra) o dinheiro e quanto. Sem a conta, fica só o valor. */
export function fundingSteps(options: OperationOptions, asksAccount: boolean) {
    const schema = (asksAccount ? fullSchema : amountSchema) as typeof fullSchema;
    return [
        defineStep<typeof schema, PartialOperationDraft>({
            id: FUNDING_STEP_ID,
            title: asksAccount ? "Meio de Pagamento e Valor" : "Valor",
            description: asksAccount ? "Escolha o meio de pagamento e informe o valor da operação." : "Informe o valor da operação.",
            schema,
            fields: [
                ...(asksAccount ? [accountField(options)] : []),
                {
                    name: "base.amount",
                    label: "Valor",
                    children: (_ctx, field) => <AmountField options={options} value={field.value as number | undefined} onChange={field.onChange} />,
                },
            ],
        }),
    ];
}
