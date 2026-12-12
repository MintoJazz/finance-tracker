"use client";

import * as React from "react";
import Link from "next/link";
import { DrawerHeader, EntityDrawer, type DrawerHeaderValueTone } from "@/components/entity-drawer";
import { StatusPill } from "@/components/status-pill";
import { formatCivilDate, formatMoney } from "@/lib/formatters";
import type { MovementListItem } from "@/modules/movements/models/movement-list-item.schema";
import { STATEMENT_ITEM_ACTIONS, type StatementItemActionContext } from "../../menu-actions";
import { resolveAmountAppearance, resolveCounterpartDetail } from "../../themes/statement-item";
import { StatementItemAvatar } from "./statement-item-avatar";

export interface StatementItemActionsDrawerProps {
    item?: MovementListItem | null;
    context?: StatementItemActionContext;
    open?: boolean;
    onOpenChange?: (open: boolean) => void;
    trigger?: React.ReactElement | null;
}

/** Só o que é favorável à conta ganha cor (e sinal); estornado fica sem destaque. */
function statementValueTone(item: MovementListItem): DrawerHeaderValueTone {
    if (item.isReversed) return "muted";
    return item.favorable ? "success" : "neutral";
}

export function StatementItemActionsDrawer({
    item,
    context,
    open,
    onOpenChange,
    trigger,
}: StatementItemActionsDrawerProps) {
    const itemContext = React.useMemo(() => (item ? { ...context, item } : undefined), [item, context]);
    const counterpart = item ? resolveCounterpartDetail(item.counterpart) : null;

    return (
        <EntityDrawer open={open} onOpenChange={onOpenChange} trigger={trigger}>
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
                        {counterpart && (
                            <EntityDrawer.Detail label={counterpart.label}>
                                {counterpart.href ? (
                                    <Link
                                        href={counterpart.href}
                                        className="text-primary underline-offset-4 hover:underline"
                                    >
                                        {counterpart.text}
                                    </Link>
                                ) : (
                                    counterpart.text
                                )}
                            </EntityDrawer.Detail>
                        )}
                    </EntityDrawer.Details>
                </>
            )}
            <EntityDrawer.Actions actions={STATEMENT_ITEM_ACTIONS} context={itemContext} />
            <EntityDrawer.DangerActions actions={STATEMENT_ITEM_ACTIONS} context={itemContext} />
        </EntityDrawer>
    );
}
