"use client";

import * as React from "react";
import { pickDefaultInvoice } from "@/domain/cycles/core/pick-default-invoice";
import type { CycleListItem } from "@/domain/cycles/models/cycle-list-item.schema";
import { HorizonNavigatorDesktop, HorizonNavigatorMobile } from "@/domain/cycles/ui/blocks/horizon-navigator";
import { CycleList } from "@/domain/cycles/ui/components/cycle-list";
import type { StepProps } from "@/domain/operations/ui/extension.types";
import type { Result } from "@/types/result.types";
import { getCardInvoicesAction } from "../../../actions/get-card-invoices.action";
import type { CardInvoices } from "../../../schemas/card-invoices.schema";

const toSlice = (item: CycleListItem) => ({ from: item.from, to: item.to, dueDate: item.dueDate ?? item.to, label: item.title });

/** Quantos anos separam o ano da referência do ano de hoje: a fatura da compra de outro ano abre nele. */
function yearOffset(reference: string | undefined, currentYear: number): number {
    const year = Number(reference?.slice(0, 4));
    return Number.isInteger(year) && year >= 2000 && year <= 2100 ? year - currentYear : 0;
}

type Loaded = { key: string; result: Result<CardInvoices> };

/**
 * Passo da fatura: o navegador de anos e a lista de ciclos do cartão, com a fatura escolhida
 * destacada. Escreve só na própria fatia. Na primeira leitura, se não há fatura válida para este
 * cartão, a que contém a data da compra vem pré-escolhida.
 */
function InvoiceStep({ draft, setIntentSlice, variant }: StepProps & { variant: "desktop" | "mobile" }) {
    const cardId = draft.base?.accountId;
    const dueDate = draft.base?.dueDate;
    const slice = draft.intents?.CHOOSE_CARD_INVOICE;
    const selectedFrom = slice?.from || null;
    const currentYear = new Date().getFullYear();

    const [offset, setOffset] = React.useState(() => yearOffset(selectedFrom ? slice?.dueDate : dueDate, currentYear));
    const [loaded, setLoaded] = React.useState<Loaded | null>(null);
    const checked = React.useRef(false);

    const key = cardId ? `${cardId}:${offset}` : null;

    // Lê o estado atual sem refazer a busca quando ele muda.
    const onLoaded = React.useEffectEvent((result: Result<CardInvoices>) => {
        if (!result.success || checked.current) return;
        checked.current = true;

        const stillValid = selectedFrom !== null && result.data.invoices.some((invoice) => invoice.from === selectedFrom);
        if (stillValid) return;

        // Sem fatura válida para este cartão: vai para o ano da compra e escolhe a fatura da data.
        const target = yearOffset(dueDate, currentYear);
        if (offset !== target) {
            checked.current = false;
            setOffset(target);
            return;
        }
        const chosen = pickDefaultInvoice(result.data.invoices, dueDate);
        if (chosen) setIntentSlice("CHOOSE_CARD_INVOICE", toSlice(chosen));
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
    const horizon = current?.success ? current.data.horizon : null;
    const error = !cardId ? "Selecione um cartão de crédito primeiro." : current && !current.success ? current.error : null;

    const Navigator = variant === "desktop" ? HorizonNavigatorDesktop : HorizonNavigatorMobile;

    return (
        <div className="flex flex-col gap-3">
            {horizon && <Navigator horizon={horizon} isLoading={loading} onPrev={() => setOffset((value) => value - 1)} onNext={() => setOffset((value) => value + 1)} />}
            {error ? (
                <p className="py-6 text-center text-sm text-muted-foreground">{error}</p>
            ) : (
                <div className="max-h-64 overflow-y-auto rounded-lg border border-border">
                    <CycleList items={invoices} isLoading={loading} isSelected={(item) => item.from === selectedFrom} onSelectItem={(item) => setIntentSlice("CHOOSE_CARD_INVOICE", toSlice(item))} />
                </div>
            )}
        </div>
    );
}

/** Desktop e mobile diferem só no navegador de anos. Trocar de cartão recomeça o passo (`key`). */
export const InvoiceStepDesktop = (props: StepProps) => <InvoiceStep key={props.draft.base?.accountId} {...props} variant="desktop" />;
export const InvoiceStepMobile = (props: StepProps) => <InvoiceStep key={props.draft.base?.accountId} {...props} variant="mobile" />;
