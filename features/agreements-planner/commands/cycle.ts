import { CreditCard, Layers, Power, PowerOff, Repeat } from "lucide-react";
import type { CycleAgreementType, CycleListItem } from "@/domain/cycles/models/cycle-list-item.schema";
import { resolveAgreementHref } from "@/domain/cycles/ui/themes/cycle-agreement";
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

/** Ações do ciclo na gaveta do mobile, onde o acordo se abre por "Vínculos" (DIR-UX-013). */
export const PLANNER_CYCLE_DRAWER_COMMANDS: PlannerCycleCommand[] = [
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

/** Menu da linha e detalhe do ciclo no desktop, que não têm "Vínculos". */
export const PLANNER_CYCLE_COMMANDS: PlannerCycleCommand[] = [
    { id: "open-recurrence", label: "Abrir recorrência", icon: Repeat, hidden: isNot("RECURRENCE"), href },
    { id: "open-installment", label: "Abrir parcelamento", icon: Layers, hidden: isNot("INSTALLMENT"), href },
    { id: "open-invoice", label: "Abrir fatura", icon: CreditCard, hidden: isNot("CARD_INVOICE"), href },
    ...PLANNER_CYCLE_DRAWER_COMMANDS,
];
