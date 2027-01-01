"use client";

import * as React from "react";
import { z } from "zod";
import { defineStep, useWizard } from "@/components/wizard";
import { acceptsAccount, replacedParts } from "@/domain/operations/core/base-parts";
import { INTENT_RULES } from "@/domain/operations/core/intents";
import { BaseSliceSchema, type PartialOperationDraft } from "@/domain/operations/models/operation-draft.schema";
import type { AccountOption, OperationOptions } from "@/domain/operations/models/operation-options.schema";
import { AccountEntityPicker } from "@/domain/operations/ui/components/account-entity-picker";

export const accountSchema = z.object({ base: BaseSliceSchema.pick({ accountId: true }) });

/** A conta escolhida; nenhuma quando a operação não a pede, mesmo que uma tenha ficado no rascunho. */
export function useChosenAccount({ accounts }: OperationOptions): AccountOption | undefined {
    const { data } = useWizard<PartialOperationDraft>();
    return replacedParts(data, INTENT_RULES).has("account") ? undefined : accounts.find(({ id }) => id === data.base?.accountId);
}

export function AccountPicker({ accounts, variant, value, onChange }: { accounts: readonly AccountOption[]; variant: "carousel" | "grid"; value?: number | null; onChange: (id: number | null) => void }) {
    const { data, update } = useWizard<PartialOperationDraft>();
    const { kind: operation, nature, intents } = data;
    // Só as contas que servem: receber num cartão não existe, e uma intenção pode restringir mais.
    const available = React.useMemo(() => accounts.filter((a) => acceptsAccount({ kind: operation, nature, intents }, a.kind, INTENT_RULES)), [accounts, operation, nature, intents]);

    return (
        <AccountEntityPicker
            accounts={available}
            value={value}
            variant={variant}
            onChange={(account) => {
                onChange(account?.id ?? null);
                // Conta e tipo mudam juntos: o fluxo (oferta da fatura) lê o tipo na hora.
                update({ base: { accountId: account?.id ?? null, accountKind: account?.kind ?? null } });
            }}
        />
    );
}

/** Passo base: a conta (carteira ou cartão). O tipo vem da opção, nunca digitado. */
export function accountSteps(options: OperationOptions, variant: "carousel" | "grid") {
    return [
        defineStep<typeof accountSchema, PartialOperationDraft>({
            id: "account",
            title: "Meio de Pagamento",
            description: "Escolha o meio de pagamento desta operação.",
            schema: accountSchema,
            fields: [
                {
                    name: "base.accountId",
                    children: (_ctx, field) => <AccountPicker accounts={options.accounts} variant={variant} value={field.value as number | undefined} onChange={field.onChange} />,
                },
            ],
        }),
    ];
}
