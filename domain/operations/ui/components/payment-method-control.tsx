"use client";

import type { PaymentMethodRef } from "@/domain/agreements/models/payment-method.schema";
import type { AccountOption } from "@/domain/operations/models/operation-options.schema";
import { AccountEntityPicker } from "./account-entity-picker";
import { PaymentMethodCombobox } from "./payment-method-combobox";

export interface PaymentMethodControlProps {
    id?: string;
    "aria-invalid"?: boolean;
    accounts: readonly AccountOption[];
    /** `compact`: uma linha, para telas com muitos campos. `list`: a lista aberta, para uma tela só dela. */
    variant: "compact" | "list";
    value: PaymentMethodRef | null | undefined;
    onChange: (method: PaymentMethodRef | null) => void;
    onBlur?: () => void;
}

/** Escolhe a conta e guarda só o id e o tipo dela. */
export function PaymentMethodControl({ accounts, variant, value, onChange, ...input }: PaymentMethodControlProps) {
    const props = {
        accounts,
        value: value?.id ?? null,
        onChange: (account: AccountOption | null) => onChange(account && { id: account.id, kind: account.kind }),
    };
    return variant === "compact" ? <PaymentMethodCombobox {...input} {...props} /> : <AccountEntityPicker {...props} variant="carousel" isOptional />;
}
