import { Ban, CalendarClock, CircleCheck, CircleSlash, CreditCard, Layers, Pencil, Power, PowerOff, Repeat, Undo2 } from "lucide-react";
import { hasPaymentToUndo } from "@/domain/cycles/core/plan-cycle-undo";
import { invoiceAmountBlocker } from "@/domain/cycles/core/plan-invoice-amount";
import type { CycleStatus } from "@/domain/cycles/models/cycle-primitives.schema";
import type { CycleAgreementType, CycleDirection, CycleListItem } from "@/domain/cycles/models/cycle-list-item.schema";
import { cycleBillHref, invoiceAmountHref } from "@/domain/cycles/ui/href";
import { resolveAgreementHref } from "@/domain/cycles/ui/themes/cycle-agreement";
import { operationHref } from "@/domain/operations/ui/href";
import { toPlannerCycleRef } from "@/features/agreements-planner/schemas/planner-cycle.schema";
import { PLANNER_GROUP_BY_STATUS } from "@/features/agreements-planner/schemas/planner-group.schema";
import { toCivilString } from "@/lib/civil-date";
import type { PlannerCycleCommand, PlannerCycleCommandContext } from "./types";

type Context = { item: CycleListItem } & PlannerCycleCommandContext;

const isNot = (type: CycleAgreementType) => ({ item }: Context) => item.agreement?.type !== type;
const href = ({ item }: Context) => resolveAgreementHref(item) ?? "";

/** Interruptor da recorrência do ciclo; `null` nos outros acordos. */
const enabledOf = ({ item: { agreement }, isRecurrenceEnabled }: Context) =>
    agreement?.type === "RECURRENCE" ? isRecurrenceEnabled(agreement.target.id) : null;

const setEnabled = ({ item: { agreement }, onSetRecurrenceEnabled }: Context, isEnabled: boolean) => {
    if (agreement) onSetRecurrenceEnabled(agreement.target, isEnabled);
};

/** O ciclo que aceita ação: o do acordo arquivado é só histórico. */
function liveCycle({ item, findCycle }: Context) {
    const cycle = findCycle(item);
    return cycle && !cycle.isArchived ? cycle : null;
}

/**
 * O endereço que abre a operação já no ciclo; `null` quando não há o que pagar ou quando o acordo é com
 * outra pessoa, que ainda não se paga por aqui. Quem decide mesmo é o servidor, ao abrir e ao gravar.
 */
function paymentHref(context: Context): string | null {
    const cycle = liveCycle(context);
    if (!cycle || cycle.counterparty || PLANNER_GROUP_BY_STATUS[cycle.status] === "DONE") return null;
    // Sem lançamento, o restante é zero e a conta nasce junto com o pagamento.
    if (cycle.hasEntries && cycle.remaining <= 0) return null;
    return operationHref({ kind: { key: "PAY_CYCLE", slice: { cycle: toPlannerCycleRef(cycle) } } });
}

/** O ciclo com pagamento a desfazer; o do acordo com outra pessoa mexe também no espaço dela e não se desfaz por aqui. */
function paidCycle(context: Context) {
    const cycle = liveCycle(context);
    return cycle && !cycle.counterparty && hasPaymentToUndo(cycle.agreement.type, cycle) ? cycle : null;
}

/** O ciclo da recorrência que está nesta situação; o acordo com outra pessoa mexe também no espaço dela. */
function recurrenceCycle(context: Context, status: CycleStatus) {
    const cycle = liveCycle(context);
    return cycle?.agreement.type === "RECURRENCE" && !cycle.counterparty && cycle.status === status ? cycle : null;
}

/** As saídas do vencido sem registro, além do pagamento (`DIR-DOM-042`). O texto muda com a direção, e o rótulo é fixo: um comando para cada. */
const unrecordedCommands = (direction: CycleDirection, labels: { bill: string; waive: string }): PlannerCycleCommand[] => {
    const cycleOf = (context: Context) => {
        const cycle = recurrenceCycle(context, "UNRECORDED");
        return cycle?.direction === direction ? cycle : null;
    };
    const suffix = direction.toLowerCase();
    return [
        {
            id: `record-bill-${suffix}`,
            label: labels.bill,
            icon: CalendarClock,
            hidden: (context) => cycleOf(context) === null,
            href: (context) => {
                const cycle = cycleOf(context);
                return cycle ? cycleBillHref(cycle.agreement.target.id, cycle.from) : "";
            },
        },
        {
            id: `waive-cycle-${suffix}`,
            label: labels.waive,
            icon: CircleSlash,
            hidden: (context) => cycleOf(context) === null,
            onClick: (context) => {
                const cycle = cycleOf(context);
                if (cycle) context.onWaiveCycle(cycle);
            },
        },
    ];
};

/** O formulário do total da fatura; `null` nos outros ciclos e na fatura que ainda não começou. */
function invoiceHref(context: Context): string | null {
    const cycle = liveCycle(context);
    if (!cycle || invoiceAmountBlocker(toPlannerCycleRef(cycle), toCivilString(new Date())) !== null) return null;
    return invoiceAmountHref(cycle.agreement.target.id, cycle.from);
}

/** O pontual que se edita por aqui; o combinado com outra pessoa mexe também no espaço dela. */
function oneTimeCycle(context: Context) {
    const cycle = liveCycle(context);
    return cycle?.agreement.type === "ONE_TIME" && !cycle.counterparty ? cycle : null;
}

/** O pontual que ainda dá para cancelar; com pagamento, primeiro se desfaz o pagamento. */
function cancelableCycle(context: Context) {
    const cycle = oneTimeCycle(context);
    return cycle && !hasPaymentToUndo("ONE_TIME", cycle) ? cycle : null;
}

/** Ações do ciclo na gaveta do mobile, onde o acordo se abre por "Vínculos" (DIR-UX-013). */
export const PLANNER_CYCLE_DRAWER_COMMANDS: PlannerCycleCommand[] = [
    {
        id: "pay-cycle",
        label: "Marcar pagamento",
        icon: CircleCheck,
        hidden: (context) => paymentHref(context) === null,
        href: (context) => paymentHref(context) ?? "",
    },
    {
        id: "define-invoice-amount",
        label: "Definir valor",
        icon: Pencil,
        hidden: (context) => invoiceHref(context) === null,
        href: (context) => invoiceHref(context) ?? "",
    },
    ...unrecordedCommands("DEBIT", { bill: "Ainda vou pagar", waive: "Não houve cobrança" }),
    ...unrecordedCommands("CREDIT", { bill: "Ainda vou receber", waive: "Não houve recebimento" }),
    {
        id: "undo-waiver",
        label: "Desfazer dispensa",
        icon: Undo2,
        hidden: (context) => recurrenceCycle(context, "WAIVED") === null,
        onClick: (context) => {
            const cycle = recurrenceCycle(context, "WAIVED");
            if (cycle) context.onUndoWaiver(cycle);
        },
    },
    {
        id: "undo-payment",
        label: "Desfazer pagamento",
        icon: Undo2,
        hidden: (context) => paidCycle(context) === null,
        onClick: (context) => {
            const cycle = paidCycle(context);
            if (cycle) context.onUndoPayment(cycle);
        },
    },
    {
        id: "edit-one-time",
        label: "Editar lançamento",
        icon: Pencil,
        hidden: (context) => oneTimeCycle(context) === null,
        href: (context) => `/planner/one-time/${oneTimeCycle(context)?.agreement.target.id ?? ""}/edit`,
    },
    {
        id: "cancel-one-time",
        label: "Cancelar lançamento",
        icon: Ban,
        variant: "destructive",
        hidden: (context) => cancelableCycle(context) === null,
        onClick: (context) => {
            const cycle = cancelableCycle(context);
            if (cycle) context.onCancelOneTime(cycle);
        },
    },
    {
        id: "disable-recurrence",
        label: "Desativar recorrência",
        icon: PowerOff,
        hidden: (context) => enabledOf(context) !== true,
        onClick: (context) => setEnabled(context, false),
    },
    {
        id: "enable-recurrence",
        label: "Ativar recorrência",
        icon: Power,
        hidden: (context) => enabledOf(context) !== false,
        onClick: (context) => setEnabled(context, true),
    },
];

/** Menu da linha no desktop, que não tem "Vínculos". */
export const PLANNER_CYCLE_COMMANDS: PlannerCycleCommand[] = [
    ...PLANNER_CYCLE_DRAWER_COMMANDS,
    { id: "open-recurrence", label: "Abrir recorrência", icon: Repeat, hidden: isNot("RECURRENCE"), href },
    { id: "open-installment", label: "Abrir parcelamento", icon: Layers, hidden: isNot("INSTALLMENT"), href },
    { id: "open-invoice", label: "Abrir fatura", icon: CreditCard, hidden: isNot("CARD_INVOICE"), href },
];
