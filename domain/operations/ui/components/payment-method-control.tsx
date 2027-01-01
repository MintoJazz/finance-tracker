"use client";

import type { PaymentMethodRef } from "@/domain/agreements/models/payment-method.schema";
import type { AccountOption } from "@/domain/operations/models/operation-options.schema";
import { AccountEntityPicker } from "./account-entity-picker";

export interface PaymentMethodControlProps {
    accounts: readonly AccountOption[];
    value: PaymentMethodRef | null | undefined;
    onChange: (method: PaymentMethodRef | null) => void;
}

/** A lista aberta, para uma tela só dela. Escolhe a conta e guarda só o id e o tipo dela. */
export function PaymentMethodControl({ accounts, value, onChange }: PaymentMethodControlProps) {
    return (
        <AccountEntityPicker
            accounts={accounts}
            value={value?.id ?? null}
            onChange={(account) => onChange(account && { id: account.id, kind: account.kind })}
            variant="carousel"
            isOptional
        />
    );
}
