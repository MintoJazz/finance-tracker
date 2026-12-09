"use client";

import * as React from "react";
import { ActionsDrawer } from "@/components/actions/drawer";
import type { InstallmentListItem } from "@/modules/installments/models/schemas/installment-item.schema";
import {
    INSTALLMENT_LIST_ACTIONS,
    type InstallmentActionContext,
    type InstallmentItemAction,
} from "../../menu-actions";
import { InstallmentActionsDrawerHeader } from "./header";

export interface InstallmentActionsDrawerProps {
    installment?: InstallmentListItem | null;
    context?: InstallmentActionContext;
    actions?: InstallmentItemAction[];
    open?: boolean;
    onOpenChange?: (open: boolean) => void;
    trigger?: React.ReactElement | null;
}

export function InstallmentActionsDrawer({
    installment,
    context,
    actions = INSTALLMENT_LIST_ACTIONS,
    open,
    onOpenChange,
    trigger = null,
}: InstallmentActionsDrawerProps) {
    const itemContext = React.useMemo(
        () =>
            installment && context
                ? { ...context, item: installment }
                : undefined,
        [installment, context]
    );

    return (
        <ActionsDrawer
            open={open}
            onOpenChange={onOpenChange}
            actions={itemContext ? actions : []}
            context={itemContext}
            trigger={trigger}
            header={
                installment ? (
                    <InstallmentActionsDrawerHeader installment={installment} />
                ) : null
            }
        />
    );
}

export default InstallmentActionsDrawer;
export * from "../../menu-actions";
export * from "./header";
