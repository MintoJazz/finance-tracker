"use client";

import * as React from "react";
import { EntityPicker, type EntityPickerItem } from "@/components/entity-picker";
import { locateDefaultInvoice } from "@/domain/cycles/core/locate-default-invoice";
import type { CycleListItem } from "@/domain/cycles/models/cycle-list-item.schema";
import { CYCLE_STATUS_THEME, resolveCycleStatusLabel, STATUS_BADGE_CLASSES } from "@/domain/cycles/ui/themes/cycle-status";
import type { StepProps } from "@/domain/operations/ui/extension.types";
import { formatCivilDate, formatOptionalMoney } from "@/lib/formatters";
import { cn } from "@/lib/utils";
import type { Result } from "@/types/result.types";
import { getCardInvoicesAction } from "../../../actions/get-card-invoices.action";
import type { CardInvoices } from "../../../schemas/card-invoices.schema";

const toSlice = (item: CycleListItem) => ({ from: item.from, to: item.to, dueDate: item.dueDate ?? item.to, label: item.title });

const dayMonth = (civil: string) => formatCivilDate(civil).slice(0, 5);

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
        subtitle: `${dayMonth(invoice.from)} a ${dayMonth(invoice.to)} • Venc. ${formatCivilDate(invoice.dueDate ?? invoice.to)}`,
        extra: <span className="shrink-0 text-xs font-semibold tabular-nums text-foreground">{formatOptionalMoney(invoice.amount)}</span>,
        keywords: [invoice.title, statusLabel],
    };
}

/** Quantos anos separam o ano da referência do ano de hoje: a fatura da compra de outro ano abre nele. */
function yearOffset(reference: string | undefined, currentYear: number): number {
    const year = Number(reference?.slice(0, 4));
    return Number.isInteger(year) && year >= 2000 && year <= 2100 ? year - currentYear : 0;
}

type Loaded = { key: string; result: Result<CardInvoices> };

/**
 * Passo da fatura: o seletor com as faturas de um ano do cartão e a navegação entre anos. Escreve só na própria fatia. Na primeira leitura, se não há fatura válida para este
 * cartão, a que contém a data da compra vem pré-escolhida.
 */
function InvoiceStep({ draft, options, setIntentSlice, variant }: StepProps & { variant: "carousel" | "grid" }) {
    const cardId = draft.base?.accountId;
    const dueDate = draft.base?.dueDate;
    const slice = draft.intents?.CHOOSE_CARD_INVOICE;
    const selectedFrom = slice?.from || null;
    const currentYear = new Date().getFullYear();

    const [offset, setOffset] = React.useState(() => yearOffset(selectedFrom ? slice?.dueDate : dueDate, currentYear));
    const [loaded, setLoaded] = React.useState<Loaded | null>(null);
    const checked = React.useRef(false);
    const nextYearChecked = React.useRef(false);

    const key = cardId ? `${cardId}:${offset}` : null;

    // Lê o estado atual sem refazer a busca quando ele muda.
    const onLoaded = React.useEffectEvent((result: Result<CardInvoices>) => {
        if (!result.success || checked.current) return;
        checked.current = true;

        const stillValid = selectedFrom !== null && result.data.invoices.some((invoice) => invoice.from === selectedFrom);
        if (stillValid) return;

        // Sem fatura válida para este cartão: procura a da data da compra, que pode vencer no ano seguinte.
        const location = locateDefaultInvoice({
            items: result.data.invoices,
            date: dueDate,
            year: currentYear + offset,
            dateYear: currentYear + yearOffset(dueDate, currentYear),
            nextYearChecked: nextYearChecked.current,
        });
        if (location.kind === "open-year") {
            checked.current = false;
            nextYearChecked.current = location.nextYearChecked;
            setOffset(location.year - currentYear);
            return;
        }
        if (location.invoice) setIntentSlice("CHOOSE_CARD_INVOICE", toSlice(location.invoice));
    });

    React.useEffect(() => {
        if (!cardId || !key) return;
        let cancelled = false;

        getCardInvoicesAction({ cardId, offset })
            .then((result) => {
                if (cancelled) return;
                setLoaded({ key, result });
                onLoaded(result);
            })
            .catch(() => {
                if (!cancelled) setLoaded({ key, result: { success: false, error: "Não foi possível carregar as faturas deste cartão." } });
            });

        return () => {
            cancelled = true;
        };
    }, [cardId, offset, key]);

    const current = loaded?.key === key ? loaded.result : null;
    const loading = key !== null && current === null;
    const invoices = current?.success ? current.data.invoices : [];
    const displayYear = String(currentYear + offset);
    const error = !cardId ? "Selecione um cartão de crédito primeiro." : current && !current.success ? current.error : null;
    const cardColor = options.accounts.find((account) => account.id === cardId)?.color;

    return (
        <EntityPicker<string>
            hideIcon
            items={invoices.map((invoice) => toPickerItem(invoice, cardColor))}
            value={selectedFrom}
            onChange={(from) => {
                const invoice = invoices.find((candidate) => candidate.from === from);
                if (invoice) setIntentSlice("CHOOSE_CARD_INVOICE", toSlice(invoice));
            }}
            variant={variant}
            searchable={false}
            allowDeselect={false}
            loading={loading}
            listClassName="max-h-[210px] sm:max-h-[240px]"
            emptyMessage={error ?? `Nenhuma fatura encontrada em ${displayYear}`}
            navigator={{
                title: displayYear,
                canPrev: true,
                canNext: true,
                onPrev: () => setOffset((value) => value - 1),
                onNext: () => setOffset((value) => value + 1),
                isLoading: loading,
                prevLabel: "Ano anterior",
                nextLabel: "Próximo ano",
            }}
        />
    );
}

/** Desktop e mobile diferem só na forma do seletor. Trocar de cartão recomeça o passo (`key`). */
export const InvoiceStepDesktop = (props: StepProps) => <InvoiceStep key={props.draft.base?.accountId} {...props} variant="grid" />;
export const InvoiceStepMobile = (props: StepProps) => <InvoiceStep key={props.draft.base?.accountId} {...props} variant="carousel" />;
