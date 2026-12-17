"use client";

import * as React from "react";
import { DrawerHeader, EntityDrawer, ProgressSummary, toPercent } from "@/components/entity-drawer";
import { formatCivilDate, formatMoney } from "@/lib/formatters";
import type { Action } from "@/types/actions.types";
import { AccountLinkDetails, AccountLinks } from "@/domain/movements/ui/components/account-links";
import type { CycleListItem } from "@/domain/cycles/models/cycle-list-item.schema";
import { PAYMENT_LABELS, type CycleSettlementLabels } from "../../themes/cycle-status";
import { CycleStatusAvatar, CycleStatusPill } from "@/domain/cycles/ui/components/cycle-list/item";

export interface CycleItemActionsDrawerProps<TContext = unknown> {
    item: CycleListItem | null;
    /** Ações por ciclo, de quem usa a lista. Sem ações, a gaveta mostra só o resumo. */
    actions?: Action<{ item: CycleListItem } & TContext>[];
    context?: TContext;
    /** Rótulo do valor principal no vocabulário de quem usa (ex.: "Valor previsto"). */
    amountLabel?: string;
    /** Textos de quitação no vocabulário de quem usa. Padrão: "Paga" / "Pago". */
    settlementLabels?: CycleSettlementLabels;
    onOpenChange: (open: boolean) => void;
}

function Money({ value }: { value: number }) {
    return <span className="font-mono tabular-nums">{formatMoney(value)}</span>;
}

/**
 * Gaveta do ciclo tocado na lista (mobile). O cabeçalho mostra o valor do ciclo; o resumo
 * complementa com pago × em aberto (DIR-DOM-036: pago e transferido nunca se somam). Sem pagamento
 * por ciclo (`paid` nulo), o em aberto também não aparece: a dívida está na conta ligada.
 */
export function CycleItemActionsDrawer<TContext = unknown>({
    item,
    actions = [],
    context,
    amountLabel = "Valor",
    settlementLabels = PAYMENT_LABELS,
    onOpenChange,
}: CycleItemActionsDrawerProps<TContext>) {
    const itemContext = React.useMemo(
        () => (item ? ({ ...context, item } as { item: CycleListItem } & TContext) : undefined),
        [item, context]
    );

    return (
        <EntityDrawer open={Boolean(item)} onOpenChange={onOpenChange} trigger={null}>
            {item && (
                <>
                    <DrawerHeader>
                        <DrawerHeader.Leading>
                            <CycleStatusAvatar item={item} size="xl" />
                        </DrawerHeader.Leading>
                        <DrawerHeader.Title>{item.title}</DrawerHeader.Title>
                        <DrawerHeader.Value tone={item.status === "PROJECTED" ? "muted" : "neutral"}>
                            {formatMoney(item.amount)}
                        </DrawerHeader.Value>
                        <DrawerHeader.Meta>
                            <DrawerHeader.Context>
                                {item.dueDate ? `Venc. ${formatCivilDate(item.dueDate)}` : "Sem vencimento"}
                            </DrawerHeader.Context>
                            <DrawerHeader.Badge>
                                <CycleStatusPill item={item} settlementLabels={settlementLabels} />
                            </DrawerHeader.Badge>
                        </DrawerHeader.Meta>
                    </DrawerHeader>

                    {item.paid !== null && (
                        <EntityDrawer.Summary>
                            <ProgressSummary
                                start={{ label: settlementLabels.amount, value: formatMoney(item.paid) }}
                                end={{ label: "Em aberto", value: formatMoney(item.remaining) }}
                                percent={toPercent(item.paid, item.amount)}
                                tone="success"
                            />
                        </EntityDrawer.Summary>
                    )}

                    <EntityDrawer.Details>
                        <EntityDrawer.Detail label={amountLabel}>
                            <Money value={item.amount} />
                        </EntityDrawer.Detail>
                        <EntityDrawer.Detail label="Vigência">
                            {formatCivilDate(item.from)} a {formatCivilDate(item.to)}
                        </EntityDrawer.Detail>
                        {item.transferred !== null && (
                            <EntityDrawer.Detail label="Transferido">
                                <Money value={item.transferred} />
                            </EntityDrawer.Detail>
                        )}
                        <AccountLinkDetails links={item.links} />
                    </EntityDrawer.Details>

                    <AccountLinks links={item.links} />
                </>
            )}
            <EntityDrawer.Actions actions={actions} context={itemContext} />
            <EntityDrawer.DangerActions actions={actions} context={itemContext} />
        </EntityDrawer>
    );
}
