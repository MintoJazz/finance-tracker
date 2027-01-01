"use client";

import { DrawerActionBox } from "@/components/actions/drawer-action-box";
import { resolveActions } from "@/components/actions/resolve";
import { DrawerHeader, EntityDrawer } from "@/components/entity-drawer";
import { SideDrawer } from "@/components/side-drawer";
import type { CycleStatus } from "@/domain/cycles/models/cycle-primitives.schema";
import { CycleAvatar, CycleStatusPill } from "@/domain/cycles/ui/components/cycle-list/item";
import { CyclePaymentSummary } from "@/domain/cycles/ui/components/cycle-list/payment-summary";
import { toAgreementLink } from "@/domain/cycles/ui/themes/cycle-agreement";
import {
    CYCLE_AGREEMENT_TYPE_LABELS,
    resolveCycleAmountTone,
    resolveCycleMainAmount,
} from "@/domain/cycles/ui/themes/cycle-status";
import { AccountLinkDetails, AccountLinks } from "@/domain/movements/ui/references/account-links";
import { PLANNER_CYCLE_DRAWER_COMMANDS } from "@/features/agreements-planner/commands/cycle";
import type { PlannerCycleCommandContext } from "@/features/agreements-planner/commands/types";
import { counterpartyModeLabel } from "@/features/agreements-planner/components/counterparty-labels";
import type { PlannerCycle } from "@/features/agreements-planner/types";
import { formatCivilDate, formatMoney, formatOptionalMoney } from "@/lib/formatters";

const STATUS_NOTES: Partial<Record<CycleStatus, string>> = {
    UNRECORDED: "A confirmar: o vencimento passou e nada foi registrado. O valor é o previsto e fica fora dos totais.",
    PROJECTED: "Ainda é uma previsão. O valor pode mudar até o ciclo abrir.",
};

const UNDEFINED_AMOUNT_NOTE = "Sem valor definido: ele é informado ao marcar o pagamento e, até lá, fica fora dos totais.";

/** O vencido sem registro explica antes por que está ali. */
const noteOf = ({ status, amount, direction }: PlannerCycle) => {
    if (status === "WAIVED") return `Você confirmou que não houve ${direction === "DEBIT" ? "cobrança" : "recebimento"} neste ciclo.`;
    if (amount !== null) return STATUS_NOTES[status];
    return status === "UNRECORDED" ? "A confirmar: o vencimento passou e nada foi registrado. O valor é pedido ao pagar ou ao registrar a conta." : UNDEFINED_AMOUNT_NOTE;
};

interface Props {
    item: PlannerCycle;
    commandContext: PlannerCycleCommandContext;
    isOpen: boolean;
    onClose: () => void;
}

const runAction = (action: { onClick?: () => void | Promise<void> }) => void action.onClick?.();

/** Detalhe do ciclo ao lado da lista. No mobile, é a gaveta do ciclo. */
export function CycleDrawerDesktop({ item, commandContext, isOpen, onClose }: Props) {
    const { agreement, counterparty, subtitle, paid, transferred } = item;
    const main = resolveCycleMainAmount(item);
    const note = noteOf(item);
    const hasPayment = paid !== null && item.status !== "UNRECORDED" && item.status !== "WAIVED";
    const agreementLink = toAgreementLink(item);
    const actions = resolveActions(PLANNER_CYCLE_DRAWER_COMMANDS, { ...commandContext, item });

    return (
        <SideDrawer isOpen={isOpen} onClose={onClose} title="Ciclo">
            <DrawerHeader>
                <DrawerHeader.Leading>
                    <CycleAvatar item={item} size="xl" />
                </DrawerHeader.Leading>
                <DrawerHeader.Title render={<h3 />}>{item.title}</DrawerHeader.Title>
                <DrawerHeader.Value tone={resolveCycleAmountTone(item)}>{formatOptionalMoney(main.amount)}</DrawerHeader.Value>
                <DrawerHeader.Meta>
                    <DrawerHeader.Context>
                        {main.total !== null && "Em aberto · "}
                        {item.dueDate ? `Venc. ${formatCivilDate(item.dueDate)}` : "Sem vencimento"}
                    </DrawerHeader.Context>
                    <DrawerHeader.Badge>
                        <CycleStatusPill item={item} />
                    </DrawerHeader.Badge>
                </DrawerHeader.Meta>
            </DrawerHeader>

            {note && <p className="text-center text-xs text-muted-foreground">{note}</p>}
            {hasPayment && <CyclePaymentSummary item={item} paid={paid} />}

            <EntityDrawer.Details>
                {agreement && (
                    <EntityDrawer.Detail label="Tipo">{CYCLE_AGREEMENT_TYPE_LABELS[agreement.type]}</EntityDrawer.Detail>
                )}
                {subtitle && (
                    <EntityDrawer.Detail label={agreement?.type === "CARD_INVOICE" ? "Referência" : "Categoria"}>
                        {subtitle}
                    </EntityDrawer.Detail>
                )}
                {counterparty && (
                    <>
                        <EntityDrawer.Detail label={item.direction === "DEBIT" ? "Para" : "De"}>
                            {counterparty.party.name}
                        </EntityDrawer.Detail>
                        <EntityDrawer.Detail label="Cobrança">
                            {counterpartyModeLabel(counterparty, item.direction)}
                        </EntityDrawer.Detail>
                    </>
                )}
                <EntityDrawer.Detail label="Vigência">
                    {formatCivilDate(item.from)} a {formatCivilDate(item.to)}
                </EntityDrawer.Detail>
                {transferred !== null && (
                    <EntityDrawer.Detail label="Transferido">{formatMoney(transferred)}</EntityDrawer.Detail>
                )}
                <AccountLinkDetails links={item.links} />
            </EntityDrawer.Details>

            <AccountLinks links={agreementLink ? [agreementLink, ...item.links] : item.links} />

            {actions.length > 0 && (
                <EntityDrawer.Section label="Ações">
                    <DrawerActionBox actions={actions} onRun={runAction} keepOpen className="rounded-none border-0" />
                </EntityDrawer.Section>
            )}
        </SideDrawer>
    );
}
