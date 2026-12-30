"use client";

import * as React from "react";
import { z } from "zod";
import { EntityPicker, type EntityPickerItem } from "@/components/entity-picker";
import { defineStep, useWizard } from "@/components/wizard";
import { acceptsAccount } from "@/domain/operations/core/base-parts";
import { INTENT_RULES } from "@/domain/operations/core/intents";
import { BaseSliceSchema, OptionalAccountSchema, type PartialOperationDraft } from "@/domain/operations/models/operation-draft.schema";
import type { AccountOption, OperationOptions } from "@/domain/operations/models/operation-options.schema";

const requiredSchema = z.object({ base: BaseSliceSchema.pick({ accountId: true }) });
const optionalSchema = z.object({ base: OptionalAccountSchema.pick({ accountId: true }) });

/** O que o passo da conta exige; opcional, dá para seguir sem escolher. */
export const accountSchema = (isOptional: boolean) => (isOptional ? optionalSchema : requiredSchema);

export function AccountPicker({ accounts, variant, isOptional, value, onChange }: { accounts: readonly AccountOption[]; variant: "carousel" | "grid"; isOptional: boolean; value?: number | null; onChange: (id: number | null) => void }) {
    const { data, update } = useWizard<PartialOperationDraft>();
    const { kind: operation, nature, intents } = data;
    // Só as contas que servem: receber num cartão não existe, e uma intenção pode restringir mais.
    const available = React.useMemo(() => accounts.filter((a) => acceptsAccount({ kind: operation, nature, intents }, a.kind, INTENT_RULES)), [accounts, operation, nature, intents]);

    const items = React.useMemo<EntityPickerItem<number>[]>(
        () =>
            available.map((a) => ({
                id: a.id,
                title: a.name,
                titleText: a.name,
                subtitle: a.subtitle,
                icon: a.icon ?? (a.kind === "CREDIT" ? "CreditCard" : "Wallet"),
                color: a.color,
                keywords: [a.kind.toLowerCase(), a.subtitle, a.name],
            })),
        [available],
    );

    return (
        <EntityPicker<number>
            items={items}
            value={value}
            variant={variant}
            searchPlaceholder="Buscar meio de pagamento..."
            emptyMessage="Nenhum meio de pagamento encontrado"
            allowDeselect={isOptional}
            onChange={(id) => {
                const account = accounts.find((a) => a.id === id) ?? null;
                if (!account && !isOptional) return;
                onChange(account?.id ?? null);
                // Conta e tipo mudam juntos: o fluxo (oferta da fatura) lê o tipo na hora.
                update({ base: { accountId: account?.id ?? null, accountKind: account?.kind ?? null } });
            }}
        />
    );
}

/** Passo base: a conta (carteira ou cartão). O tipo vem da opção, nunca digitado. */
export function accountSteps(options: OperationOptions, variant: "carousel" | "grid", isOptional: boolean) {
    const schema = accountSchema(isOptional);
    return [
        defineStep<typeof schema, PartialOperationDraft>({
            id: "account",
            title: "Meio de Pagamento",
            description: "Escolha o meio de pagamento desta operação.",
            schema,
            fields: [
                {
                    name: "base.accountId",
                    children: (_ctx, field) => <AccountPicker accounts={options.accounts} variant={variant} isOptional={isOptional} value={field.value as number | undefined} onChange={field.onChange} />,
                },
            ],
        }),
    ];
}
