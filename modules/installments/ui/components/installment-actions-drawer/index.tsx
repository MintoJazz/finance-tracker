"use client";

import * as React from "react";
import { DrawerHeader, EntityDrawer, ProgressSummary, toPercent } from "@/components/entity-drawer";
import { formatCivilDate, formatMoney } from "@/lib/formatters";
import {
    isInstallmentPaid,
    type InstallmentListItem,
} from "@/modules/installments/models/schemas/installment-item.schema";
import {
    formatInstallmentNextDue,
    getInstallmentSourceLabel,
} from "@/modules/installments/ui/themes/installment.themes";
import {
    INSTALLMENT_LIST_ACTIONS,
    type InstallmentActionContext,
    type InstallmentItemAction,
} from "../../menu-actions";
import { InstallmentAvatar } from "../installment-avatar";
import { InstallmentStatusPill } from "../installment-status-badge";

export interface InstallmentActionsDrawerProps {
    installment?: InstallmentListItem | null;
    context?: InstallmentActionContext;
    actions?: InstallmentItemAction[];
    open?: boolean;
    onOpenChange?: (open: boolean) => void;
    trigger?: React.ReactElement | null;
}

/** Cabeçalho com a parcela vigente; o resumo complementa com pago × total da compra. */
export function InstallmentActionsDrawer({
    installment,
    context,
    actions = INSTALLMENT_LIST_ACTIONS,
    open,
    onOpenChange,
    trigger = null,
}: InstallmentActionsDrawerProps) {
    const itemContext = React.useMemo(
        () => (installment && context ? { ...context, item: installment } : undefined),
        [installment, context]
    );
    const paid = installment ? isInstallmentPaid(installment) : false;

    return (
        <EntityDrawer open={open} onOpenChange={onOpenChange} trigger={trigger}>
            {installment && (
                <>
                    <DrawerHeader>
                        <DrawerHeader.Leading>
                            <InstallmentAvatar item={installment} size="xl" />
                        </DrawerHeader.Leading>
                        <DrawerHeader.Title>{installment.description}</DrawerHeader.Title>
                        <DrawerHeader.Value tone={paid ? "muted" : "danger"}>
                            {formatMoney(installment.installmentAmount)}
                        </DrawerHeader.Value>
                        <DrawerHeader.Meta>
                            <DrawerHeader.Context>{getInstallmentSourceLabel(installment)}</DrawerHeader.Context>
                            <DrawerHeader.Badge>
                                <InstallmentStatusPill item={installment} />
                            </DrawerHeader.Badge>
                        </DrawerHeader.Meta>
                    </DrawerHeader>

                    <EntityDrawer.Summary>
                        <ProgressSummary
                            start={{ label: "Pago", value: formatMoney(installment.paidAmount) }}
                            end={{ label: "Total", value: formatMoney(installment.totalAmount) }}
                            percent={toPercent(installment.paidAmount, installment.totalAmount)}
                            tone="success"
                        />
                    </EntityDrawer.Summary>

                    <EntityDrawer.Details>
                        <EntityDrawer.Detail label="Categoria">
                            {installment.category?.name ?? "Sem categoria"}
                        </EntityDrawer.Detail>
                        <EntityDrawer.Detail label="Origem">{getInstallmentSourceLabel(installment)}</EntityDrawer.Detail>
                        <EntityDrawer.Detail label="Parcelas">
                            {installment.paidInstallments} de {installment.totalInstallments} pagas
                        </EntityDrawer.Detail>
                        <EntityDrawer.Detail label="Próximo vencimento">
                            {formatInstallmentNextDue(installment)}
                        </EntityDrawer.Detail>
                        {installment.purchaseDate && (
                            <EntityDrawer.Detail label="Compra">
                                {formatCivilDate(installment.purchaseDate)}
                            </EntityDrawer.Detail>
                        )}
                    </EntityDrawer.Details>
                </>
            )}
            <EntityDrawer.Actions actions={actions} context={itemContext} />
            <EntityDrawer.DangerActions actions={actions} context={itemContext} />
        </EntityDrawer>
    );
}

export default InstallmentActionsDrawer;
export * from "../../menu-actions";
