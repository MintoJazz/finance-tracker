"use client";

import * as React from "react";
import { Calendar } from "lucide-react";
import { useWatch } from "react-hook-form";
import { EntityPicker } from "@/components/entity-picker";
import { OptionPickerField } from "@/components/option-rows";
import type { CycleListItem } from "@/domain/cycles/models/cycle-list-item.schema";
import { toInvoiceOption, toInvoicePickerItem } from "@/domain/cycles/ui/components/invoice-option";
import { firstInvoiceOf, type FirstInvoice } from "@/domain/installments/models/installment-form.schema";
import { useFirstInvoices } from "@/features/create-installment/hooks/use-first-invoices";
import type { InstallmentFormValues } from "@/features/create-installment/schemas/create-installment.schema";
import type { InstallmentFormOptions } from "@/features/create-installment/schemas/form-options.schema";
import type { FormFieldItem } from "@/types/form.types";

type Item = FormFieldItem<InstallmentFormValues>;

interface ControlProps {
    id?: string;
    "aria-invalid"?: boolean;
    cardId: number;
    purchaseDate: string;
    value: FirstInvoice | null;
    onChange: (invoice: FirstInvoice | null) => void;
}

const toFirstInvoice = (cardId: number, { from, to, dueDate, title }: CycleListItem): FirstInvoice => ({ cardId, from, dueDate: dueDate ?? to, label: title });

/** Computador: um campo comum. Sem escolher, vale a fatura da data da compra, que já vem marcada na lista. */
function DesktopControl({ cardId, purchaseDate, value, onChange, ...field }: ControlProps) {
    const [isOpen, setIsOpen] = React.useState(false);
    const list = useFirstInvoices({ cardId, purchaseDate, selected: value, isEnabled: isOpen });
    return (
        <OptionPickerField
            {...field}
            leading={<Calendar className="size-4 text-muted-foreground" />}
            value={value?.label ?? null}
            placeholder="Pela data da compra"
            clearLabel="Limpar fatura"
            onClear={() => onChange(null)}
            options={list.invoices.map(toInvoiceOption)}
            selectedId={list.selectedFrom}
            onSelect={(from) => {
                const invoice = list.invoices.find((candidate) => candidate.from === from);
                if (invoice) onChange(toFirstInvoice(cardId, invoice));
            }}
            isOpen={isOpen}
            onOpenChange={setIsOpen}
            pages={{ title: list.year, previousLabel: "Ano anterior", onPrevious: list.openPreviousYear, nextLabel: "Próximo ano", onNext: list.openNextYear }}
            searchPlaceholder="Buscar fatura..."
            emptyMessage={list.isLoading ? "Carregando faturas..." : list.emptyMessage}
        />
    );
}

/** Celular: a lista aberta, numa tela só dela. */
function MobileControl({ cardId, purchaseDate, value, onChange, color }: ControlProps & { color: string | null | undefined }) {
    const list = useFirstInvoices({ cardId, purchaseDate, selected: value, isEnabled: true });
    return (
        <EntityPicker<string>
            hideIcon
            items={list.invoices.map((invoice) => toInvoicePickerItem(invoice, color))}
            value={list.selectedFrom}
            onChange={(from) => {
                const invoice = list.invoices.find((candidate) => candidate.from === from);
                if (invoice) onChange(toFirstInvoice(cardId, invoice));
            }}
            variant="carousel"
            searchable={false}
            allowDeselect={false}
            loading={list.isLoading}
            listClassName="max-h-[210px] sm:max-h-[240px]"
            emptyMessage={list.emptyMessage}
            navigator={{ title: list.year, canPrev: true, canNext: true, onPrev: list.openPreviousYear, onNext: list.openNextYear, isLoading: list.isLoading, prevLabel: "Ano anterior", nextLabel: "Próximo ano" }}
        />
    );
}

type FieldProps = Pick<ControlProps, "id" | "aria-invalid" | "onChange"> & { options?: InstallmentFormOptions };

/** Liga o campo ao cartão e à data do formulário; trocar um deles recomeça a lista (`key`). */
function FirstInvoiceControl({ options, ...field }: FieldProps) {
    const [paymentMethod, purchaseDate, firstInvoice] = useWatch<InstallmentFormValues, ["paymentMethod", "purchaseDate", "firstInvoice"]>({ name: ["paymentMethod", "purchaseDate", "firstInvoice"] });
    if (paymentMethod?.kind !== "CREDIT") return null;
    const control = { ...field, cardId: paymentMethod.id, purchaseDate, value: firstInvoiceOf({ paymentMethod, firstInvoice }) };
    const key = `${paymentMethod.id}:${purchaseDate}`;
    return options ? <MobileControl key={key} {...control} color={options.accounts.find(({ id }) => id === paymentMethod.id)?.color} /> : <DesktopControl key={key} {...control} />;
}

export const firstInvoiceSelectField: Item = {
    name: "firstInvoice",
    label: "Fatura da 1ª parcela",
    hidden: ({ paymentMethod }) => paymentMethod?.kind !== "CREDIT",
    children: (_ctx, { onChange }) => <FirstInvoiceControl onChange={onChange} />,
};

export const createFirstInvoiceListField = (options: InstallmentFormOptions): Item => ({
    name: "firstInvoice",
    children: (_ctx, { onChange }) => <FirstInvoiceControl onChange={onChange} options={options} />,
});
