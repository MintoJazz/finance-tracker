import {
    AlertCircle,
    ArrowRightLeft,
    CheckCircle2,
    CircleDot,
    CircleSlash,
    Clock,
    type LucideIcon,
} from "lucide-react";
import { BADGE_TONE_CLASSES } from "@/components/badge-tones";
import type { StatusTone } from "@/components/status-pill";
import type { CycleAgreementType, CycleDirection, CycleListItem } from "@/domain/cycles/models/cycle-list-item.schema";
import type { CycleStatus } from "@/domain/cycles/models/cycle-primitives.schema";

/**
 * Vocabulário visual da situação de um ciclo: um mapa fixo por situação, sem contexto.
 * Funciona para todos os ciclos porque a regra da situação é uma só (DIR-DOM-037).
 */
export type CycleStatusTone = "destructive" | "amber" | "emerald" | "neutral";

export interface CycleStatusTheme {
    label: string;
    tone: CycleStatusTone;
    icon: LucideIcon;
}

export const CYCLE_STATUS_THEME: Record<CycleStatus, CycleStatusTheme> = {
    PROJECTED: { label: "Projetada", tone: "neutral", icon: CircleDot },
    OPEN: { label: "Aberta", tone: "neutral", icon: Clock },
    PENDING: { label: "Pendente", tone: "neutral", icon: Clock },
    PARTIAL: { label: "Parcial", tone: "amber", icon: Clock },
    OVERDUE: { label: "Atrasada", tone: "destructive", icon: AlertCircle },
    PAID: { label: "Paga", tone: "emerald", icon: CheckCircle2 },
    TRANSFERRED: { label: "Transferida", tone: "neutral", icon: ArrowRightLeft },
    // Ciclo vencido sem nenhum lançamento: o passado não é projetado.
    UNRECORDED: { label: "Não registrada", tone: "neutral", icon: CircleDot },
    WAIVED: { label: "Dispensada", tone: "neutral", icon: CircleSlash },
    // Variação de filtro (DIR-DOM-037); só aparece numa linha se a agregação a devolver.
    SETTLED: { label: "Quitada", tone: "emerald", icon: CheckCircle2 },
};

/** Textos de quitação, pela direção do ciclo. A situação é a mesma; só o texto muda. */
export const CYCLE_SETTLEMENT_LABELS: Record<CycleDirection, { status: string; amount: string }> = {
    DEBIT: { status: "Paga", amount: "Pago" },
    CREDIT: { status: "Recebida", amount: "Recebido" },
};

export function resolveCycleStatusLabel(status: CycleStatus, direction: CycleDirection): string {
    return status === "PAID" ? CYCLE_SETTLEMENT_LABELS[direction].status : CYCLE_STATUS_THEME[status].label;
}

export const CYCLE_AGREEMENT_TYPE_LABELS: Record<CycleAgreementType, string> = {
    RECURRENCE: "Recorrência",
    INSTALLMENT: "Parcelamento",
    ONE_TIME: "Lançamento marcado",
    CARD_INVOICE: "Fatura",
};

/** Tom do valor: a direção; apagado quando é só previsão (projetada ou vencida sem registro) ou sem valor, ou se não houve cobrança. */
export function resolveCycleAmountTone({
    status,
    direction,
    amount,
}: {
    status: CycleStatus;
    direction: CycleDirection;
    amount: number | null;
}): "success" | "danger" | "muted" {
    if (amount === null || status === "PROJECTED" || status === "UNRECORDED" || status === "WAIVED") return "muted";
    return direction === "CREDIT" ? "success" : "danger";
}

/**
 * O valor em destaque: o do ciclo (`null` se ainda não definido) ou, quando ele foi pago em parte, o que ainda falta. `total` só vem
 * nesse caso, para quem mostra o destaque dizer de quanto ele é parte.
 */
export function resolveCycleMainAmount({
    amount,
    paid,
    remaining,
}: Pick<CycleListItem, "amount" | "paid" | "remaining">): { amount: number | null; total: number | null } {
    const isPartlyPaid = (paid ?? 0) > 0 && remaining > 0;
    return isPartlyPaid ? { amount: remaining, total: amount } : { amount, total: null };
}

/** Selo (fundo + borda + texto) por tom. */
export const STATUS_BADGE_CLASSES: Record<CycleStatusTone, string> = BADGE_TONE_CLASSES;

/** Tom global (etiqueta da lista mobile e da gaveta) de cada tom de ciclo. */
export const CYCLE_TONE_TO_STATUS_TONE: Record<CycleStatusTone, StatusTone> = {
    destructive: "danger",
    amber: "warning",
    emerald: "success",
    neutral: "neutral",
};
