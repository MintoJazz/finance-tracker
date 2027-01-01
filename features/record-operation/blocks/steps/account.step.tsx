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

/** Só as contas que servem: receber num cartão não existe, e uma intenção pode restringir mais. */
export function useAvailableAccounts(accounts: readonly AccountOption[]): readonly AccountOption[] {
    const { kind: operation, nature, intents } = useWizard<PartialOperationDraft>().data;
    return React.useMemo(() => accounts.filter((a) => acceptsAccount({ kind: operation, nature, intents }, a.kind, INTENT_RULES)), [accounts, operation, nature, intents]);
}

function AccountPicker({ accounts, value, onChange }: { accounts: readonly AccountOption[]; value?: number | null; onChange: (id: number | null) => void }) {
    const { update } = useWizard<PartialOperationDraft>();
    const available = useAvailableAccounts(accounts);

    return (
        <AccountEntityPicker
            accounts={available}
            value={value}
            variant="carousel"
            onChange={(account) => {
                onChange(account?.id ?? null);
                // Conta e tipo mudam juntos: o fluxo (oferta da fatura) lê o tipo na hora.
                update({ base: { accountId: account?.id ?? null, accountKind: account?.kind ?? null } });
            }}
        />
    );
}

/** Passo base do celular: a conta (carteira ou cartão). O tipo vem da opção, nunca digitado. */
export function accountSteps(options: OperationOptions) {
    return [
        defineStep<typeof accountSchema, PartialOperationDraft>({
            id: "account",
            title: "Meio de Pagamento",
            description: "Escolha o meio de pagamento desta operação.",
            schema: accountSchema,
            fields: [
                {
                    name: "base.accountId",
                    children: (_ctx, field) => <AccountPicker accounts={options.accounts} value={field.value as number | undefined} onChange={field.onChange} />,
                },
            ],
        }),
    ];
}
