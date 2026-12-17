"use client";

import * as React from "react";
import { DrawerHeader, EntityDrawer, type DrawerHeaderValueTone } from "@/components/entity-drawer";
import { StatusPill } from "@/components/status-pill";
import { formatCivilDate, formatMoney } from "@/lib/formatters";
import type { MovementListItem } from "@/domain/movements/models/movement-list-item.schema";
import type { Action } from "@/types/actions.types";
import { AccountLinkDetails, AccountLinks } from "../components/account-links";
import { StatementItemAvatar } from "../components/statement-item-avatar";
import { resolveAmountAppearance } from "../themes/statement-item";

/** O que cada ação do item recebe: o contexto de quem usa a gaveta mais o próprio item. */
export type StatementItemContext<TContext> = TContext & { item: MovementListItem };

export interface StatementItemDrawerProps<TContext extends object> {
    item?: MovementListItem | null;
    actions: Action<StatementItemContext<TContext>>[];
    context: TContext;
    open?: boolean;
    onOpenChange?: (open: boolean) => void;
}

/** Só o que é favorável à conta ganha cor (e sinal); estornado fica sem destaque. */
function statementValueTone(item: MovementListItem): DrawerHeaderValueTone {
    if (item.isReversed) return "muted";
    return item.favorable ? "success" : "neutral";
}

export function StatementItemDrawer<TContext extends object>({
    item,
    actions,
    context,
    open,
    onOpenChange,
}: StatementItemDrawerProps<TContext>) {
    const itemContext = React.useMemo(() => (item ? { ...context, item } : undefined), [item, context]);

    return (
        <EntityDrawer open={open} onOpenChange={onOpenChange}>
            {item && (
                <>
                    <DrawerHeader>
                        <DrawerHeader.Leading>
                            <StatementItemAvatar item={item} size="xl" />
                        </DrawerHeader.Leading>
                        <DrawerHeader.Title>{item.title}</DrawerHeader.Title>
                        <DrawerHeader.Value
                            tone={statementValueTone(item)}
                            className={item.isReversed ? "line-through" : undefined}
                        >
                            {resolveAmountAppearance(item).prefix}
                            {formatMoney(item.amount)}
                        </DrawerHeader.Value>
                        <DrawerHeader.Meta>
                            <DrawerHeader.Context>{item.typeLabel}</DrawerHeader.Context>
                            {item.isReversed && (
                                <DrawerHeader.Badge>
                                    <StatusPill tone="neutral">Estornada</StatusPill>
                                </DrawerHeader.Badge>
                            )}
                        </DrawerHeader.Meta>
                    </DrawerHeader>

                    <EntityDrawer.Details>
                        <EntityDrawer.Detail label="Data">{formatCivilDate(item.date)}</EntityDrawer.Detail>
                        <EntityDrawer.Detail label="Tipo">{item.typeLabel}</EntityDrawer.Detail>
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
