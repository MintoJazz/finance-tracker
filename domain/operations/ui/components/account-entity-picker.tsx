"use client";

import * as React from "react";
import { EntityPicker, type EntityPickerItem } from "@/components/entity-picker";
import { pinAccount } from "@/domain/operations/core/account-options";
import type { AccountOption } from "@/domain/operations/models/operation-options.schema";

export interface AccountEntityPickerProps {
    /** Só as contas que servem para o que se está fazendo. */
    accounts: readonly AccountOption[];
    value?: number | null;
    onChange: (account: AccountOption | null) => void;
    /** Permite ficar sem conta, tocando de novo na escolhida. */
    isOptional?: boolean;
    variant?: "carousel" | "grid";
}

const toItem = (account: AccountOption): EntityPickerItem<number> => ({
    id: account.id,
    title: account.name,
    titleText: account.name,
    subtitle: account.subtitle,
    icon: account.icon ?? (account.kind === "CREDIT" ? "CreditCard" : "Wallet"),
    color: account.color,
    keywords: [account.kind.toLowerCase(), account.subtitle, account.name],
});

/** A lista de meios de pagamento: carteiras e cartões. */
export function AccountEntityPicker({ accounts, value, onChange, isOptional = false, variant = "grid" }: AccountEntityPickerProps) {
    // Só a que já vinha marcada ao abrir: escolher outra não pode mover a lista debaixo do dedo.
    const [initialId] = React.useState(value);
    const items = React.useMemo(() => pinAccount(accounts, initialId).map(toItem), [accounts, initialId]);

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
                if (account || isOptional) onChange(account);
            }}
        />
    );
}
