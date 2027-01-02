"use client";

import { ArchivedBadge } from "@/components/archived/archived-badge";
import { EntityAvatar } from "@/components/entity-avatar";
import { DrawerHeader, EntityDrawer, ProgressSummary, toPercent } from "@/components/entity-drawer";
import { formatCivilDate, formatMoney } from "@/lib/formatters";
import { cardHref, walletHref } from "@/lib/routes";
import { isInstallmentPaid } from "@/domain/installments/core/installment-status";
import type { InstallmentSummary } from "@/domain/installments/models/installment.schema";
import {
    formatInstallmentNextDue,
    getInstallmentSourceLabel,
    INSTALLMENT_TYPE_LABELS,
} from "@/domain/installments/ui/themes/installment";
import { InstallmentAvatar } from "@/domain/installments/ui/components/installment-avatar";
import { InstallmentStatusPill } from "@/domain/installments/ui/components/installment-status-badge";
import type { ActionInput } from "@/types/actions.types";

interface Props<TContext> {
    /** `null`: gaveta fechada, sem item. */
    installment: InstallmentSummary | null;
    onClose: () => void;
    actions: ActionInput<TContext>;
    context: TContext | undefined;
}

/** Cabeçalho com a parcela vigente; o resumo complementa com pago × total da compra. */
export function InstallmentDrawer<TContext>({ installment, onClose, actions, context }: Props<TContext>) {
    const paid = installment ? isInstallmentPaid(installment) : false;

    return (
        <EntityDrawer
            open={installment !== null}
            onOpenChange={(open) => {
                if (!open) onClose();
            }}
            trigger={null}
        >
            {installment && (
                <>
                    <DrawerHeader>
                        <DrawerHeader.Leading>
                            <InstallmentAvatar item={installment} size="xl" />
                        </DrawerHeader.Leading>
                        <DrawerHeader.Title>{installment.name}</DrawerHeader.Title>
                        <DrawerHeader.Value tone={paid ? "muted" : "danger"}>
                            {formatMoney(installment.installmentAmount)}
                        </DrawerHeader.Value>
                        <DrawerHeader.Meta>
                            <DrawerHeader.Context>{getInstallmentSourceLabel(installment)}</DrawerHeader.Context>
                            <DrawerHeader.Badge>
                                {installment.isArchived ? <ArchivedBadge size="sm" /> : <InstallmentStatusPill item={installment} />}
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
                        {!installment.card && (
                            <EntityDrawer.Detail label="Origem">{INSTALLMENT_TYPE_LABELS[installment.type]}</EntityDrawer.Detail>
                        )}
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

                    <EntityDrawer.Links>
                        {installment.card && (
                            <EntityDrawer.Link
                                media={<EntityAvatar {...installment.card} />}
                                label="Cartão"
                                name={installment.card.name}
                                href={cardHref(installment.card.id)}
                            />
                        )}
                        {installment.wallet && (
                            <EntityDrawer.Link
                                media={<EntityAvatar {...installment.wallet} />}
                                label="Carteira"
                                name={installment.wallet.name}
                                href={walletHref(installment.wallet.id)}
                            />
                        )}
                        {installment.category && (
                            <EntityDrawer.Link
                                media={<EntityAvatar {...installment.category} />}
                                label="Categoria"
                                name={`${installment.category.parentName} › ${installment.category.name}`}
                            />
                        )}
                    </EntityDrawer.Links>
                </>
            )}
            <EntityDrawer.Actions actions={actions} context={context} />
            <EntityDrawer.DangerActions actions={actions} context={context} />
        </EntityDrawer>
    );
}
