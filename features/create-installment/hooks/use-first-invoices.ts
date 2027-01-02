"use client";

import * as React from "react";
import { invoiceYearOffset, locateDefaultInvoice } from "@/domain/cycles/core/locate-default-invoice";
import type { CycleListItem } from "@/domain/cycles/models/cycle-list-item.schema";
import type { FirstInvoice } from "@/domain/installments/models/installment-form.schema";
import { getCardInvoicesAction } from "@/features/card-invoices/actions/get-card-invoices.action";

interface Options {
    cardId: number;
    purchaseDate: string | undefined;
    selected: FirstInvoice | null;
    /** Só lê as faturas enquanto verdadeiro. */
    isEnabled: boolean;
}

type Loaded = { offset: number; invoices: CycleListItem[]; error: string | null };

const LOAD_ERROR = "Não foi possível carregar as faturas deste cartão.";

/**
 * As faturas de um cartão, um ano por vez, para a da 1ª parcela. Sem uma escolhida, marca a da data da compra, que pode
 * vencer no ano seguinte. Trocar de cartão ou de data recomeça: quem usa põe os dois na `key`.
 */
export function useFirstInvoices({ cardId, purchaseDate, selected, isEnabled }: Options) {
    const currentYear = new Date().getFullYear();
    const [offset, setOffset] = React.useState(() => invoiceYearOffset(selected?.dueDate ?? purchaseDate, currentYear));
    const [loaded, setLoaded] = React.useState<Loaded | null>(null);
    const isLocated = React.useRef(selected !== null);
    const nextYearChecked = React.useRef(false);

    /** Na abertura, procura o ano da fatura da data da compra. */
    const onLoaded = React.useEffectEvent((items: CycleListItem[]) => {
        if (isLocated.current) return;
        const location = locateDefaultInvoice({
            items,
            date: purchaseDate,
            year: currentYear + offset,
            dateYear: currentYear + invoiceYearOffset(purchaseDate, currentYear),
            nextYearChecked: nextYearChecked.current,
        });
        if (location.kind === "choose") {
            isLocated.current = true;
            return;
        }
        nextYearChecked.current = location.nextYearChecked;
        setOffset(location.year - currentYear);
    });

    React.useEffect(() => {
        if (!isEnabled) return;
        let isCancelled = false;

        getCardInvoicesAction({ cardId, offset })
            .then((result) => {
                if (isCancelled) return;
                setLoaded({ offset, invoices: result.success ? result.data.invoices : [], error: result.success ? null : result.error });
                if (result.success) onLoaded(result.data.invoices);
            })
            .catch(() => {
                if (!isCancelled) setLoaded({ offset, invoices: [], error: LOAD_ERROR });
            });

        return () => {
            isCancelled = true;
        };
    }, [cardId, offset, isEnabled]);

    const current = loaded?.offset === offset ? loaded : null;
    const invoices = current?.invoices ?? [];
    const byDate = purchaseDate ? invoices.find(({ from, to }) => from <= purchaseDate && purchaseDate <= to) : undefined;
    const year = String(currentYear + offset);
    const turnYear = (delta: number) => {
        isLocated.current = true;
        setOffset((value) => value + delta);
    };

    return {
        invoices,
        selectedFrom: selected?.from ?? byDate?.from ?? null,
        isLoading: isEnabled && current === null,
        emptyMessage: current?.error ?? `Nenhuma fatura encontrada em ${year}`,
        year,
        openPreviousYear: () => turnYear(-1),
        openNextYear: () => turnYear(1),
    };
}
