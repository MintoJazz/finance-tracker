"use client";

import * as React from "react";
import { Wallet } from "lucide-react";
import { OptionHint, OptionRow } from "@/components/option-rows";
import type { PaymentMethodRef } from "@/domain/agreements/models/payment-method.schema";
import type { AccountOption } from "@/domain/operations/models/operation-options.schema";
import { AccountEntityPicker } from "./account-entity-picker";

interface Props {
    /** Só as contas que servem para o acordo. */
    accounts: readonly AccountOption[];
    label: string;
    fallback: string;
    hint: string;
    value: PaymentMethodRef | null;
    onChange: (method: PaymentMethodRef | null) => void;
}

/** A linha do meio de pagamento no bloco "Opcional" de um acordo. */
export function PaymentMethodRow({ accounts, label, fallback, hint, value, onChange }: Props) {
    const [isOpen, setIsOpen] = React.useState(false);
    return (
        <OptionRow
            icon={Wallet}
            label={label}
            value={accounts.find(({ id }) => id === value?.id)?.name ?? null}
            fallback={fallback}
            onClear={() => onChange(null)}
            isOpen={isOpen}
            onOpenChange={setIsOpen}
        >
            <AccountEntityPicker
                accounts={accounts}
                value={value?.id}
                isOptional
                onChange={(account) => {
                    // Tocar na que já estava escolhida só fecha: para tirar, há o "x" da linha.
                    if (account) onChange({ id: account.id, kind: account.kind });
                    setIsOpen(false);
                }}
            />
            <OptionHint>{hint}</OptionHint>
        </OptionRow>
    );
}
