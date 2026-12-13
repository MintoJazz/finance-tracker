import {
    AlertCircle,
    ArrowRightLeft,
    CheckCircle2,
    CircleDot,
    Clock,
    type LucideIcon,
} from "lucide-react";
import type { StatusTone } from "@/components/status-pill";
import type { CycleStatus } from "@/modules/cycles/models/cycle-primitives.schema";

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
    // Variação de filtro (DIR-DOM-037); só aparece numa linha se a agregação a devolver.
    SETTLED: { label: "Quitada", tone: "emerald", icon: CheckCircle2 },
};

/**
 * Textos de quitação, passados por quem usa a lista: todos os ciclos de um contrato têm a mesma
 * direção, então não é dado do item. A situação é a mesma; só o texto muda.
 */
export interface CycleSettlementLabels {
    /** Situação quitada ("Paga"). */
    status: string;
    /** Valor já quitado ("Pago"). */
    amount: string;
}

export const PAYMENT_LABELS: CycleSettlementLabels = { status: "Paga", amount: "Pago" };
export const RECEIPT_LABELS: CycleSettlementLabels = { status: "Recebida", amount: "Recebido" };

export function resolveCycleStatusLabel(
    status: CycleStatus,
    settlementLabels: CycleSettlementLabels = PAYMENT_LABELS
): string {
    return status === "PAID" ? settlementLabels.status : CYCLE_STATUS_THEME[status].label;
}

/** Selo (fundo + borda + texto) por tom. */
export const STATUS_BADGE_CLASSES: Record<CycleStatusTone, string> = {
    destructive:
        "bg-destructive/10 text-destructive border-destructive/20 dark:bg-destructive/20 dark:border-destructive/30",
    amber:
        "bg-amber-500/10 text-amber-700 border-amber-500/20 dark:bg-amber-950/40 dark:text-amber-400 dark:border-amber-800/40",
    emerald:
        "bg-emerald-500/10 text-emerald-700 border-emerald-500/20 dark:bg-emerald-950/40 dark:text-emerald-400 dark:border-emerald-800/40",
    neutral: "bg-muted/60 text-muted-foreground border-border/60",
};

/** Tom global (etiqueta da lista mobile e da gaveta) de cada tom de ciclo. */
export const CYCLE_TONE_TO_STATUS_TONE: Record<CycleStatusTone, StatusTone> = {
    destructive: "danger",
    amber: "warning",
    emerald: "success",
    neutral: "neutral",
};
