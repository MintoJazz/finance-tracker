"use client";

import * as React from "react";
import {
    Combobox,
    ComboboxContent,
    ComboboxEmpty,
    ComboboxInput,
    ComboboxItem,
    ComboboxList,
} from "@/components/ui/combobox";
import type { AccountOption } from "@/domain/operations/models/operation-options.schema";

interface Props {
    id?: string;
    "aria-invalid"?: boolean;
    /** Só as contas que servem para o acordo. */
    accounts: readonly AccountOption[];
    value?: number | null;
    onChange: (account: AccountOption | null) => void;
    onBlur?: () => void;
    placeholder?: string;
}

const norm = (text: string) =>
    text
        .normalize("NFD")
        .replace(/[\u0300-\u036f]/g, "")
        .trim()
        .toLowerCase();

/** Meio de pagamento numa linha só, para formulários com muitos campos. Opcional: limpar deixa sem meio. */
export function PaymentMethodCombobox({
    id,
    "aria-invalid": ariaInvalid,
    accounts,
    value,
    onChange,
    onBlur,
    placeholder = "Carteira ou cartão",
}: Props) {
    const selected = accounts.find((account) => account.id === value) ?? null;
    const [query, setQuery] = React.useState(selected?.name ?? "");

    // Mantém o texto alinhado ao valor quando ele muda por fora.
    const selectedKey = selected ? `${selected.id}:${selected.name}` : "";
    const [prevSelectedKey, setPrevSelectedKey] = React.useState(selectedKey);
    if (prevSelectedKey !== selectedKey) {
        setPrevSelectedKey(selectedKey);
        setQuery(selected?.name ?? "");
    }

    const q = norm(query);
    const showAll = !q || (selected !== null && q === norm(selected.name));
    const items = showAll ? accounts : accounts.filter(({ name, subtitle }) => norm(`${name} ${subtitle}`).includes(q));

    return (
        <Combobox<AccountOption>
            items={items}
            filter={null}
            value={selected}
            inputValue={query}
            onInputValueChange={setQuery}
            itemToStringLabel={(account) => account.name}
            isItemEqualToValue={(a, b) => a.id === b.id}
            onValueChange={onChange}
        >
            <ComboboxInput
                id={id}
                aria-invalid={ariaInvalid}
                placeholder={placeholder}
                showClear={selected !== null}
                className="h-9 w-full"
                onBlur={onBlur}
            />
            <ComboboxContent>
                <ComboboxEmpty>Nenhum meio de pagamento encontrado</ComboboxEmpty>
                <ComboboxList>
                    {(account: AccountOption) => (
                        <ComboboxItem key={account.id} value={account}>
                            <span className="flex min-w-0 flex-col">
                                <span className="truncate">{account.name}</span>
                                <span className="truncate text-xs text-muted-foreground">{account.subtitle}</span>
                            </span>
                        </ComboboxItem>
                    )}
                </ComboboxList>
            </ComboboxContent>
        </Combobox>
    );
}
