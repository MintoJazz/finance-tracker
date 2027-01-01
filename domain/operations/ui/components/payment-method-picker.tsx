"use client";

import * as React from "react";
import { CreditCard, Wallet } from "lucide-react";
import { OptionPickerField, OptionPickerRow } from "@/components/option-rows";
import type { PaymentMethodRef } from "@/domain/agreements/models/payment-method.schema";
import type { AccountOption } from "@/domain/operations/models/operation-options.schema";

interface PickerProps {
    /** Só as contas que servem para o acordo. */
    accounts: readonly AccountOption[];
    value: PaymentMethodRef | null;
    onChange: (method: PaymentMethodRef | null) => void;
}

const toOption = ({ id, name, subtitle, kind, icon, color }: AccountOption) => ({
    id,
    label: name,
    detail: subtitle,
    icon: icon ?? (kind === "CREDIT" ? "CreditCard" : "Wallet"),
    color,
});

function usePaymentPicker({ accounts, value, onChange }: PickerProps) {
    const [isOpen, setIsOpen] = React.useState(false);
    const options = React.useMemo(() => accounts.map(toOption), [accounts]);
    return {
        options,
        value: accounts.find(({ id }) => id === value?.id)?.name ?? null,
        selectedId: value?.id ?? null,
        onSelect: (id: string | number) => {
            const account = accounts.find((item) => item.id === id);
            if (account) onChange({ id: account.id, kind: account.kind });
        },
        onClear: () => onChange(null),
        isOpen,
        onOpenChange: setIsOpen,
        emptyMessage: "Nenhum meio de pagamento encontrado",
    };
}

interface RowProps extends PickerProps {
    label: string;
    fallback: string;
}

/** A linha do meio de pagamento no bloco "Opcional" de um acordo. */
export function PaymentMethodRow({ label, fallback, ...props }: RowProps) {
    return <OptionPickerRow {...usePaymentPicker(props)} icon={Wallet} label={label} fallback={fallback} searchPlaceholder={`Buscar ${label.toLowerCase()}...`} />;
}

interface SelectProps extends PickerProps {
    id?: string;
    "aria-invalid"?: boolean;
    /** Como o campo se chama ali, para a busca. */
    label?: string;
    /** O que acontece sem escolher. */
    placeholder: string;
}

/** O meio de pagamento como campo comum do computador: o que se escolhe nele muda o resto do formulário. */
export function PaymentMethodSelect({ id, "aria-invalid": isInvalid, label = "Meio de pagamento", placeholder, ...props }: SelectProps) {
    const Icon = props.value?.kind === "CREDIT" ? CreditCard : Wallet;
    return (
        <OptionPickerField
            {...usePaymentPicker(props)}
            id={id}
            aria-invalid={isInvalid}
            leading={<Icon className="size-4 text-muted-foreground" />}
            placeholder={placeholder}
            clearLabel={`Limpar ${label.toLowerCase()}`}
            searchPlaceholder={`Buscar ${label.toLowerCase()}...`}
        />
    );
}
