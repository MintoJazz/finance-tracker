"use client";

import * as React from "react";
import { Calendar } from "lucide-react";
import type { PickerOption } from "@/components/option-picker";
import { OptionPickerRow } from "@/components/option-rows";
import type { CycleListItem } from "@/domain/cycles/models/cycle-list-item.schema";
import { resolveCycleStatusLabel } from "@/domain/cycles/ui/themes/cycle-status";
import type { StepProps } from "@/domain/operations/ui/extension.types";
import { formatMoney } from "@/lib/formatters";
import { toSlice, useCardInvoices } from "../hooks/use-card-invoices";
import { periodText } from "../period-text";

const toOption = (invoice: CycleListItem): PickerOption => ({
    id: invoice.from,
    label: invoice.title,
    detail: `${periodText(invoice)}, ${resolveCycleStatusLabel(invoice.status, invoice.direction).toLowerCase()}`,
    extra: invoice.amount ? formatMoney(invoice.amount) : undefined,
});

/** Computador: a fatura no bloco "Opcional". Sem escolher, vale a da data, que já vem marcada na lista. */
function Row({ draft, setIntentSlice }: StepProps) {
    const date = draft.base?.dueDate ?? "";
    const [isOpen, setIsOpen] = React.useState(false);
    const [byDate, setByDate] = React.useState<string | null>(null);
    const { invoices, isLoading, emptyMessage, selectedFrom, year, openPreviousYear, openNextYear } = useCardInvoices({ draft, isEnabled: isOpen, onDefault: ({ from, to }) => setByDate(date >= from && date <= to ? from : null) });

    return (
        <OptionPickerRow
            icon={Calendar}
            label="Fatura"
            value={draft.intents?.CHOOSE_CARD_INVOICE?.label ?? null}
            fallback={draft.kind?.key === "PAY_CYCLE" ? "Pela data do pagamento" : "Pela data da compra"}
            onClear={() => setIntentSlice("CHOOSE_CARD_INVOICE", null)}
            options={invoices.map(toOption)}
            selectedId={selectedFrom ?? byDate}
            onSelect={(from) => {
                const invoice = invoices.find((candidate) => candidate.from === from);
                if (invoice) setIntentSlice("CHOOSE_CARD_INVOICE", toSlice(invoice));
            }}
            isOpen={isOpen}
            onOpenChange={setIsOpen}
            pages={{ title: year, previousLabel: "Ano anterior", onPrevious: openPreviousYear, nextLabel: "Próximo ano", onNext: openNextYear }}
            searchPlaceholder="Buscar fatura..."
            emptyMessage={isLoading ? "Carregando faturas..." : emptyMessage}
        />
    );
}

/** A fatura marcada pela data muda com o cartão e com a data (`key`). */
export const InvoiceRow = (props: StepProps) => <Row key={`${props.draft.base?.accountId}:${props.draft.base?.dueDate}`} {...props} />;
