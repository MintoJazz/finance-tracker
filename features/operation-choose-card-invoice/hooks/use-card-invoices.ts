"use client";

import * as React from "react";
import { invoiceFitsCycle } from "@/domain/cycles/core/plan-cycle-payment";
import { locateDefaultInvoice } from "@/domain/cycles/core/locate-default-invoice";
import type { CycleRange } from "@/domain/cycles/models/cycle-primitives.schema";
import type { CycleListItem } from "@/domain/cycles/models/cycle-list-item.schema";
import type { ChooseCardInvoiceSlice } from "@/domain/operations/core/intents";
import type { StepProps } from "@/domain/operations/ui/extension.types";
import type { Result } from "@/types/result.types";
import { getCardInvoicesAction } from "../actions/get-card-invoices.action";
import type { CardInvoices } from "../schemas/card-invoices.schema";

export const toSlice = (item: CycleListItem): ChooseCardInvoiceSlice => ({ from: item.from, to: item.to, dueDate: item.dueDate ?? item.to, label: item.title });

/** O período do ciclo que está sendo pago, quando nem toda fatura serve para ele. */
const periodToPay = (draft: StepProps["draft"]): CycleRange | null => (draft.kind?.key === "PAY_CYCLE" ? (draft.kind.slice?.preview.period ?? null) : null);

/** O dia mais perto da data dentro do período: a fatura dele sempre serve. */
const closestDay = (date: string | undefined, { from, to }: CycleRange) => (!date || date < from ? from : date > to ? to : date);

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
 * As faturas do cartão do rascunho, um ano por vez, a partir do ano da escolhida ou da data. Ao pagar um ciclo, só as
 * que têm algum dia em comum com ele. Trocar de
 * cartão recomeça: quem usa põe o cartão na `key`.
 */
export function useCardInvoices({ draft, isEnabled, onDefault }: Options) {
    const cardId = draft.base?.accountId;
    const period = periodToPay(draft);
    const date = period ? closestDay(draft.base?.dueDate, period) : draft.base?.dueDate;
    const slice = draft.intents?.CHOOSE_CARD_INVOICE;
    const selectedFrom = slice?.from || null;
    const currentYear = new Date().getFullYear();

    const [offset, setOffset] = React.useState(() => yearOffset(selectedFrom ? slice?.dueDate : date, currentYear));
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
            date,
            year: currentYear + offset,
            dateYear: currentYear + yearOffset(date, currentYear),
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
    const invoices = current?.success ? current.data.invoices.filter((invoice) => invoiceFitsCycle(period, invoice)) : [];
    const error = !cardId ? "Selecione um cartão de crédito primeiro." : current && !current.success ? current.error : null;

    return {
        invoices,
        isLoading: key !== null && current === null,
        emptyMessage: error ?? (period ? `Nenhuma fatura de ${year} serve para este ciclo` : `Nenhuma fatura encontrada em ${year}`),
        selectedFrom,
        year,
        openPreviousYear: () => setOffset((value) => value - 1),
        openNextYear: () => setOffset((value) => value + 1),
    };
}
