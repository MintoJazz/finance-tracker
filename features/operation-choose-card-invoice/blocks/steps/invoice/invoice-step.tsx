"use client";

import * as React from "react";
import { EntityPicker } from "@/components/entity-picker";
import type { CycleListItem } from "@/domain/cycles/models/cycle-list-item.schema";
import { toInvoicePickerItem } from "@/domain/cycles/ui/components/invoice-option";
import type { StepProps } from "@/domain/operations/ui/extension.types";
import { toSlice, useCardInvoices } from "../../../hooks/use-card-invoices";

/**
 * Passo da fatura no celular: o seletor com as faturas de um ano do cartão e a navegação entre anos. Escreve só na própria
 * fatia; a que contém a data da compra vem pré-escolhida.
 */
function InvoiceStep({ draft, options, setIntentSlice }: StepProps) {
    const choose = (invoice: CycleListItem) => setIntentSlice("CHOOSE_CARD_INVOICE", toSlice(invoice));
    const { invoices, isLoading, emptyMessage, selectedFrom, year, openPreviousYear, openNextYear } = useCardInvoices({ draft, isEnabled: true, onDefault: choose });
    const cardColor = options.accounts.find((account) => account.id === draft.base?.accountId)?.color;

    return (
        <EntityPicker<string>
            hideIcon
            items={invoices.map((invoice) => toInvoicePickerItem(invoice, cardColor))}
            value={selectedFrom}
            onChange={(from) => {
                const invoice = invoices.find((candidate) => candidate.from === from);
                if (invoice) choose(invoice);
            }}
            variant="carousel"
            searchable={false}
            allowDeselect={false}
            loading={isLoading}
            listClassName="max-h-[210px] sm:max-h-[240px]"
            emptyMessage={emptyMessage}
            navigator={{
                title: year,
                canPrev: true,
                canNext: true,
                onPrev: openPreviousYear,
                onNext: openNextYear,
                isLoading,
                prevLabel: "Ano anterior",
                nextLabel: "Próximo ano",
            }}
        />
    );
}

/** Trocar de cartão recomeça o passo (`key`). */
export const InvoiceStepMobile = (props: StepProps) => <InvoiceStep key={props.draft.base?.accountId} {...props} />;
