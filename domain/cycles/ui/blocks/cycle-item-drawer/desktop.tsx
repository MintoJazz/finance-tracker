"use client";

import { DrawerActionBox } from "@/components/actions/drawer-action-box";
import { resolveActions } from "@/components/actions/resolve";
import { EntityDrawer } from "@/components/entity-drawer";
import { SideDrawer } from "@/components/side-drawer";
import type { CycleListItem } from "@/domain/cycles/models/cycle-list-item.schema";
import type { Action } from "@/types/actions.types";
import { CycleItemDetails } from "./details";

interface Props<TContext> {
    item: CycleListItem;
    /** Nome do que está aberto, no vocabulário de quem usa (ex.: "Parcela"). */
    title: string;
    amountLabel: string;
    actions?: Action<{ item: CycleListItem } & TContext>[];
    context?: TContext;
    isOpen: boolean;
    onClose: () => void;
}

const runAction = (action: { onClick?: () => void | Promise<void> }) => void action.onClick?.();

/** Ciclo ao lado da lista. */
export function CycleItemSideDrawer<TContext = unknown>({ item, title, amountLabel, actions = [], context, isOpen, onClose }: Props<TContext>) {
    const resolved = resolveActions(actions, { ...context, item } as { item: CycleListItem } & TContext);

    return (
        <SideDrawer isOpen={isOpen} onClose={onClose} title={title}>
            <CycleItemDetails item={item} amountLabel={amountLabel} titleRender={<h3 />} />
            {resolved.length > 0 && (
                <EntityDrawer.Section label="Ações">
                    <DrawerActionBox actions={resolved} onRun={runAction} keepOpen className="rounded-none border-0" />
                </EntityDrawer.Section>
            )}
        </SideDrawer>
    );
}
