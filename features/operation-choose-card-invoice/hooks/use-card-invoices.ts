"use client";

import * as React from "react";
import { locateDefaultInvoice } from "@/domain/cycles/core/locate-default-invoice";
import type { CycleListItem } from "@/domain/cycles/models/cycle-list-item.schema";
import type { ChooseCardInvoiceSlice } from "@/domain/operations/core/intents";
import type { StepProps } from "@/domain/operations/ui/extension.types";
import type { Result } from "@/types/result.types";
import { getCardInvoicesAction } from "../actions/get-card-invoices.action";
import type { CardInvoices } from "../schemas/card-invoices.schema";

export const toSlice = (item: CycleListItem): ChooseCardInvoiceSlice => ({ from: item.from, to: item.to, dueDate: item.dueDate ?? item.to, label: item.title });

/** Quantos anos separam o ano da referência do ano de hoje: a fatura da compra de outro ano abre nele. */
function yearOffset(reference: string | undefined, currentYear: number): number {
    const year = Number(reference?.slice(0, 4));
    return Number.isInteger(year) && year >= 2000 && year <= 2100 ? year - currentYear : 0;
}

type Loaded = { key: string; result: Result<CardInvoices> };

interface Options extends Pick<StepProps, "draft"> {
    /** Só lê as faturas enquanto verdadeiro. */
    isEnabled: boolean;
    /** Na primeira leitura, sem uma fatura escolhida que seja deste cartão: a da data da compra. */
    onDefault: (invoice: CycleListItem) => void;
}

/**
 * As faturas do cartão do rascunho, um ano por vez, a partir do ano da escolhida ou da data da compra. Trocar de
 * cartão recomeça: quem usa põe o cartão na `key`.
 */
export function useCardInvoices({ draft, isEnabled, onDefault }: Options) {
    const cardId = draft.base?.accountId;
    const dueDate = draft.base?.dueDate;
    const slice = draft.intents?.CHOOSE_CARD_INVOICE;
    const selectedFrom = slice?.from || null;
    const currentYear = new Date().getFullYear();

    const [offset, setOffset] = React.useState(() => yearOffset(selectedFrom ? slice?.dueDate : dueDate, currentYear));
    const [loaded, setLoaded] = React.useState<Loaded | null>(null);
    const checked = React.useRef(false);
    const nextYearChecked = React.useRef(false);

    const key = cardId && isEnabled ? `${cardId}:${offset}` : null;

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
        if (location.invoice) onDefault(location.invoice);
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
    const year = String(currentYear + offset);
    const error = !cardId ? "Selecione um cartão de crédito primeiro." : current && !current.success ? current.error : null;

    return {
        invoices: current?.success ? current.data.invoices : [],
        isLoading: key !== null && current === null,
        emptyMessage: error ?? `Nenhuma fatura encontrada em ${year}`,
        selectedFrom,
        year,
        openPreviousYear: () => setOffset((value) => value - 1),
        openNextYear: () => setOffset((value) => value + 1),
    };
}
