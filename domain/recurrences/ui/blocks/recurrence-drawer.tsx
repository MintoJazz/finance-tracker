"use client";

import { ArchivedBadge } from "@/components/archived/archived-badge";
import { EntityAvatar } from "@/components/entity-avatar";
import { DrawerHeader, EntityDrawer } from "@/components/entity-drawer";
import type { RecurrenceSummary } from "@/domain/recurrences/models/recurrence.schema";
import { RecurrenceAvatar } from "@/domain/recurrences/ui/components/recurrence-avatar";
import { RecurrencePaymentMethodLink } from "@/domain/recurrences/ui/components/recurrence-payment-method-link";
import { RecurrenceStatusPill } from "@/domain/recurrences/ui/components/recurrence-status-badge";
import { formatRecurrenceDue, formatRecurrenceFrequency, getRecurrenceValueTone } from "@/domain/recurrences/ui/themes/recurrence";
import { formatCivilDate, formatOptionalMoney } from "@/lib/formatters";
import type { ActionInput } from "@/types/actions.types";

interface Props<TContext> {
    /** `null`: gaveta fechada, sem item. */
    recurrence: RecurrenceSummary | null;
    onClose: () => void;
    actions: ActionInput<TContext>;
    context: TContext | undefined;
}

export function RecurrenceDrawer<TContext>({ recurrence, onClose, actions, context }: Props<TContext>) {
    return (
        <EntityDrawer
            open={recurrence !== null}
            onOpenChange={(open) => {
                if (!open) onClose();
            }}
            trigger={null}
        >
            {recurrence && (
                <>
                    <DrawerHeader>
                        <DrawerHeader.Leading>
                            <RecurrenceAvatar item={recurrence} size="xl" />
                        </DrawerHeader.Leading>
                        <DrawerHeader.Title>{recurrence.name}</DrawerHeader.Title>
                        <DrawerHeader.Value tone={getRecurrenceValueTone(recurrence)}>
                            {formatOptionalMoney(recurrence.currentAmount)}
                        </DrawerHeader.Value>
                        <DrawerHeader.Meta>
                            <DrawerHeader.Context>
                                {formatRecurrenceFrequency(recurrence)} · {formatRecurrenceDue(recurrence)}
                            </DrawerHeader.Context>
                            <DrawerHeader.Badge>
                                {recurrence.isArchived ? (
                                    <ArchivedBadge feminine size="sm" />
                                ) : (
                                    <RecurrenceStatusPill item={recurrence} />
                                )}
                            </DrawerHeader.Badge>
                        </DrawerHeader.Meta>
                    </DrawerHeader>

                    <EntityDrawer.Details>
                        <EntityDrawer.Detail label="Frequência">{formatRecurrenceFrequency(recurrence)}</EntityDrawer.Detail>
                        <EntityDrawer.Detail label="Vencimento">{formatRecurrenceDue(recurrence)}</EntityDrawer.Detail>
                        {recurrence.nextDueDate && !recurrence.isArchived && (
                            <EntityDrawer.Detail label="Próximo vencimento">
                                {formatCivilDate(recurrence.nextDueDate)}
                            </EntityDrawer.Detail>
                        )}
                    </EntityDrawer.Details>

                    <EntityDrawer.Links>
                        <RecurrencePaymentMethodLink paymentMethod={recurrence.paymentMethod} />
                        {recurrence.category && (
                            <EntityDrawer.Link
                                media={<EntityAvatar {...recurrence.category} />}
                                label="Categoria"
                                name={`${recurrence.category.parentName} › ${recurrence.category.name}`}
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
