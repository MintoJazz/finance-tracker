import type { ReactNode } from "react";

export interface CycleSummaryLabels {
    total: string;
    period: string;
    dueDate: string;
    paid: string;
    open: string;
}

export interface CycleSummaryBreakdown {
    label: string;
    amount: number;
    /** O que dá para fazer com essa parte, como detalhar. */
    action?: { label: string; href: string };
}

export interface CycleSummaryProps {
    labels: CycleSummaryLabels;
    total: number;
    paid: number;
    open: number;
    period: string;
    dueDate: string;
    /** Ação sobre o total, ao lado dele. */
    totalAction?: ReactNode;
    /** Parte do total que merece uma linha própria. */
    breakdown?: CycleSummaryBreakdown;
    isLoading?: boolean;
    className?: string;
}

