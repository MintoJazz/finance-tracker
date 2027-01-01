import { describeClassification } from "@/domain/categories/core/describe-classification";
import type { OperationOptions } from "../models/operation-options.schema";
import type { FlowDraft } from "./flow";
import type { BasePart } from "./intents/intent.types";

export type SummaryValue =
    | { kind: "money"; cents: number }
    | { kind: "date"; iso: string }
    | { kind: "text"; text: string };

export type SummaryRow = { id: string; label: string; value: SummaryValue | null; stepId?: string };

export type SummaryCard = {
    id: string;
    /** Posição na revisão; a base é a primeira. */
    order: number;
    title: string;
    /** Nome de ícone do Lucide. */
    icon: string;
    badge?: { label: string; tone: "danger" | "success" | "neutral" };
    rows: SummaryRow[];
    footer?: SummaryRow[];
};

/** Passo que edita cada linha da base que tem passo próprio numa intenção. */
export type BaseEditSteps = { amount?: string; dueDate?: string };

export const BASE_SUMMARY_ORDER = 1000;

/**
 * O cartão da base na revisão: o lançamento em si, sem as linhas do que uma intenção substitui. As
 * intenções acrescentam os próprios cartões, e `editAt` troca o passo de quem tem um próprio.
 */
export function buildBaseSummary(draft: FlowDraft, options: OperationOptions, replaced: ReadonlySet<BasePart> = new Set(), editAt: BaseEditSteps = {}): SummaryCard {
    const isPay = draft.nature !== "RECEIVE";
    const amount = typeof draft.base?.amount === "number" && draft.base.amount > 0 ? draft.base.amount : null;
    const account = options.accounts.find((a) => a.id === draft.base?.accountId);
    const classification = describeClassification(
        { categoryId: draft.categoryId, newCategory: draft.newCategory, subcategoryId: draft.subcategoryId, newSubcategory: draft.newSubcategory },
        options,
    );
    const categoryText = [classification.category, classification.subcategory].filter(Boolean).join(" > ");

    const rows: SummaryRow[] = [
        ...(replaced.has("amount") ? [] : [{ id: "amount", label: replaced.has("entry") ? "Valor" : "Valor Total", value: amount ? { kind: "money", cents: amount } : null, stepId: editAt.amount ?? "amount" } satisfies SummaryRow]),
        { id: "dueDate", label: replaced.has("entry") ? "Data da operação" : "Vencimento", value: draft.base?.dueDate ? { kind: "date", iso: draft.base.dueDate } : null, stepId: editAt.dueDate ?? "date" },
        ...(replaced.has("description") ? [] : [{ id: "description", label: "Descrição", value: { kind: "text", text: draft.base?.description?.trim() || "Sem descrição" }, stepId: "description" } satisfies SummaryRow]),
        ...(replaced.has("account") ? [] : [{ id: "account", label: "Meio de Pagamento", value: { kind: "text", text: account?.name ?? "Não selecionado" }, stepId: "account" } satisfies SummaryRow]),
    ];
    if (categoryText && !replaced.has("classification")) {
        const isNew = classification.isNewCategory || classification.isNewSubcategory;
        rows.push({ id: "classification", label: "Categoria", value: { kind: "text", text: isNew ? `${categoryText} (nova)` : categoryText }, stepId: "classification" });
    }

    return {
        id: "summary.base",
        order: BASE_SUMMARY_ORDER,
        title: "Lançamento Financeiro",
        icon: isPay ? "ArrowUpRight" : "ArrowDownLeft",
        badge: { label: isPay ? "Saída" : "Entrada", tone: isPay ? "danger" : "success" },
        rows,
        footer: [{ id: "total", label: "Total", value: amount ? { kind: "money", cents: amount } : null }],
    };
}

/** Os cartões da revisão em ordem: o da base e os que as extensões ativas devolverem. */
export function sortSummaryCards(cards: readonly (SummaryCard | null | undefined)[]): SummaryCard[] {
    return cards.filter((card): card is SummaryCard => !!card).sort((a, b) => a.order - b.order || a.id.localeCompare(b.id));
}
