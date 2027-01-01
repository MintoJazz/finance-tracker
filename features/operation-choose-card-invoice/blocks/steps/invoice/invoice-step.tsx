"use client";

import * as React from "react";
import { EntityPicker, type EntityPickerItem } from "@/components/entity-picker";
import type { CycleListItem } from "@/domain/cycles/models/cycle-list-item.schema";
import { CYCLE_STATUS_THEME, resolveCycleStatusLabel, STATUS_BADGE_CLASSES } from "@/domain/cycles/ui/themes/cycle-status";
import type { StepProps } from "@/domain/operations/ui/extension.types";
import { formatCivilDate, formatOptionalMoney } from "@/lib/formatters";
import { cn } from "@/lib/utils";
import { toSlice, useCardInvoices } from "../../../hooks/use-card-invoices";
import { periodText } from "../../../period-text";

/** A fatura como opção do seletor: nome e situação, período e vencimento, valor. */
function toPickerItem(invoice: CycleListItem, cardColor: string | null | undefined): EntityPickerItem<string> {
    const statusLabel = resolveCycleStatusLabel(invoice.status, invoice.direction);
    return {
        id: invoice.from,
        color: cardColor,
        titleText: invoice.title,
        title: (
            <div className="flex min-w-0 items-center gap-2">
                <span className="truncate">{invoice.title}</span>
                <span className={cn("shrink-0 whitespace-nowrap rounded-full border px-2 py-0.5 text-[10px] font-medium leading-none transition-colors", STATUS_BADGE_CLASSES[CYCLE_STATUS_THEME[invoice.status].tone])}>{statusLabel}</span>
            </div>
        ),
        subtitle: `${periodText(invoice)} • Venc. ${formatCivilDate(invoice.dueDate ?? invoice.to)}`,
        extra: <span className="shrink-0 text-xs font-semibold tabular-nums text-foreground">{formatOptionalMoney(invoice.amount)}</span>,
        keywords: [invoice.title, statusLabel],
    };
}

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
            items={invoices.map((invoice) => toPickerItem(invoice, cardColor))}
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
