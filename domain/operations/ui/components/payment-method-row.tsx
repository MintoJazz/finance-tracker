"use client";

import * as React from "react";
import { Wallet } from "lucide-react";
import { OptionComboboxRow } from "@/components/option-rows";
import type { PaymentMethodRef } from "@/domain/agreements/models/payment-method.schema";
import type { AccountOption } from "@/domain/operations/models/operation-options.schema";

interface Props {
    /** Só as contas que servem para o acordo. */
    accounts: readonly AccountOption[];
    label: string;
    fallback: string;
    value: PaymentMethodRef | null;
    onChange: (method: PaymentMethodRef | null) => void;
}

const toOption = ({ id, name, kind, icon, color }: AccountOption) => ({ id, label: name, icon: icon ?? (kind === "CREDIT" ? "CreditCard" : "Wallet"), color });

/** A linha do meio de pagamento no bloco "Opcional" de um acordo. */
export function PaymentMethodRow({ accounts, label, fallback, value, onChange }: Props) {
    const [isOpen, setIsOpen] = React.useState(false);
    const groups = React.useMemo(
        () =>
            [
                { label: "Carteiras", items: accounts.filter(({ kind }) => kind === "WALLET").map(toOption) },
                { label: "Cartões de crédito", items: accounts.filter(({ kind }) => kind === "CREDIT").map(toOption) },
            ].filter(({ items }) => items.length > 0),
        [accounts],
    );

    return (
        <OptionComboboxRow
            groups={groups}
            icon={Wallet}
            label={label}
            value={accounts.find(({ id }) => id === value?.id)?.name ?? null}
            selectedId={value?.id ?? null}
            fallback={fallback}
            onSelect={(id) => {
                const account = accounts.find((item) => item.id === id);
                if (account) onChange({ id: account.id, kind: account.kind });
            }}
            onClear={() => onChange(null)}
            isOpen={isOpen}
            onOpenChange={setIsOpen}
            searchPlaceholder={`Buscar ${label.toLowerCase()}...`}
            emptyMessage="Nenhum meio de pagamento encontrado"
        />
    );
}
