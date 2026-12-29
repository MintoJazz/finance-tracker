import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import { renderActionIcon } from "@/components/actions/menu";
import { EntityDrawer, ProgressSummary, toPercent } from "@/components/entity-drawer";
import { Button } from "@/components/ui/button";
import type { CycleStatus } from "@/domain/cycles/models/cycle-primitives.schema";
import { CycleAmount } from "@/domain/cycles/ui/components/cycle-list/amounts";
import { CycleAvatar, CycleStatusText } from "@/domain/cycles/ui/components/cycle-list/item";
import { CYCLE_AGREEMENT_TYPE_LABELS, CYCLE_SETTLEMENT_LABELS } from "@/domain/cycles/ui/themes/cycle-status";
import { counterpartyModeLabel } from "@/features/agreements-planner/components/counterparty-labels";
import type { PlannerCycle } from "@/features/agreements-planner/types";
import { formatCivilDate, formatMoney } from "@/lib/formatters";
import type { ResolvedAction } from "@/types/actions.types";

const STATUS_NOTES: Partial<Record<CycleStatus, string>> = {
    UNRECORDED: "A confirmar: o vencimento passou e nada foi registrado. O valor é o previsto e fica fora dos totais.",
    WAIVED: "Você confirmou que não houve cobrança neste ciclo.",
    PROJECTED: "Ainda é uma previsão. O valor pode mudar até o ciclo abrir.",
};

interface Props {
    item: PlannerCycle;
    actions: ResolvedAction[];
    onBack: () => void;
}

/** Detalhe do ciclo na lateral do desktop, no lugar dos totais. No mobile, é a gaveta do ciclo. */
export function CycleDetails({ item, actions, onBack }: Props) {
    const { agreement, counterparty, subtitle, paid, transferred } = item;
    const note = STATUS_NOTES[item.status];
    const hasPayment = paid !== null && item.status !== "UNRECORDED" && item.status !== "WAIVED";

    return (
        <section aria-label="Detalhe do ciclo" className="flex flex-col gap-4 p-4">
            <div className="flex items-start gap-3">
                <Button type="button" variant="ghost" size="icon" onClick={onBack} aria-label="Voltar aos totais" className="-ml-1.5">
                    <ArrowLeft className="size-4" />
                </Button>
                <CycleAvatar item={item} />
                <div className="min-w-0 flex-1">
                    <h2 className="text-sm font-medium break-words">{item.title}</h2>
                    <CycleStatusText item={item} />
                </div>
            </div>

            <CycleAmount item={item} className="text-xl font-semibold" />

            {hasPayment && (
                <EntityDrawer.Summary>
                    <ProgressSummary
                        start={{ label: CYCLE_SETTLEMENT_LABELS[item.direction].amount, value: formatMoney(paid) }}
                        end={{ label: "Em aberto", value: formatMoney(item.remaining) }}
                        percent={toPercent(paid, item.amount)}
                        tone="success"
                    />
                </EntityDrawer.Summary>
            )}

            <EntityDrawer.Details>
                {agreement && (
                    <EntityDrawer.Detail label="Tipo">{CYCLE_AGREEMENT_TYPE_LABELS[agreement.type]}</EntityDrawer.Detail>
                )}
                <EntityDrawer.Detail label="Vencimento">
                    {item.dueDate ? formatCivilDate(item.dueDate) : "Sem vencimento"}
                </EntityDrawer.Detail>
                {subtitle && (
                    <EntityDrawer.Detail label={agreement?.type === "CARD_INVOICE" ? "Referência" : "Categoria"}>
                        {subtitle}
                    </EntityDrawer.Detail>
                )}
                {counterparty && (
                    <EntityDrawer.Detail label={item.direction === "DEBIT" ? "Para" : "De"}>
                        {counterparty.party.name}
                    </EntityDrawer.Detail>
                )}
                <EntityDrawer.Detail label="Vigência">
                    {formatCivilDate(item.from)} a {formatCivilDate(item.to)}
                </EntityDrawer.Detail>
                {transferred !== null && (
                    <EntityDrawer.Detail label="Transferido">{formatMoney(transferred)}</EntityDrawer.Detail>
                )}
            </EntityDrawer.Details>

            {counterparty && <p className="text-xs text-muted-foreground">{counterpartyModeLabel(counterparty, item.direction)}.</p>}
            {note && <p className="text-xs text-muted-foreground">{note}</p>}

            {actions.length > 0 && (
                <div className="flex flex-col gap-2">
                    {actions.map(({ id, label, icon, href, onClick }) => (
                        <Button
                            key={id}
                            type={href ? undefined : "button"}
                            variant="outline"
                            nativeButton={!href}
                            render={href ? <Link href={href} /> : undefined}
                            onClick={() => void onClick?.()}
                            className="w-full justify-start"
                        >
                            {renderActionIcon(icon, "size-4 text-muted-foreground")}
                            {label}
                        </Button>
                    ))}
                </div>
            )}
        </section>
    );
}
