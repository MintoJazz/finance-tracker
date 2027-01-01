import { CalendarClock } from "lucide-react";
import { CATEGORY_OPTION, NO_CATEGORY_TEXT } from "@/domain/categories/ui/blocks/category-classification/optional-classification";
import { buildBaseSummary, type SummaryRow } from "@/domain/operations/core/summary";
import type { OperationExtension } from "@/domain/operations/ui/extension.types";

/** O que muda no texto das linhas da base: a data é a prevista, e o meio de pagamento é só sugestão. */
const LABELS: Record<string, string> = { amount: "Valor", dueDate: "Data prevista", account: "Meio de pagamento sugerido" };

/**
 * A extensão do acordo pontual: não tem etapa nem campo próprio, só a opção nas etapas do lançamento e o
 * cartão da revisão. A regra é `core/intents/create-one-time`.
 */
export const createOneTimeExtension: OperationExtension<"CREATE_ONE_TIME"> = {
    key: "CREATE_ONE_TIME",
    flow: { addSteps: [], offerAt: ["details", "classification", "account", "amount"], takesOver: true },
    offer: { label: "Acordo pontual", icon: CalendarClock, description: "Cria uma conta a pagar ou a receber para o dia escolhido, em vez de lançar agora." },
    steps: {},
    replacesBaseSummary: true,
    summary: (draft, options) => {
        if (!draft.intents?.CREATE_ONE_TIME) return null;
        const isPay = draft.nature !== "RECEIVE";
        const hasAccount = draft.base?.accountId != null;
        const isClassified = draft.intents.CLASSIFY_ONE_TIME != null;
        const { rows, order } = buildBaseSummary(draft, options, new Set(isClassified ? [] : ["classification"]));
        return {
            id: "summary.create-one-time",
            order,
            title: "Acordo pontual",
            icon: "CalendarClock",
            badge: { label: isPay ? "A pagar" : "A receber", tone: isPay ? "danger" : "success" },
            rows: [
                ...rows.map((row): SummaryRow => ({
                    ...row,
                    label: LABELS[row.id] ?? row.label,
                    ...(row.id === "account" && !hasAccount && { value: { kind: "text", text: "Não definido" } }),
                })),
                ...(isClassified ? [] : [{ id: "classification", label: "Categoria", value: { kind: "text", text: NO_CATEGORY_TEXT } } satisfies SummaryRow]),
            ],
        };
    },
};

/** A pílula que traz a categoria de volta ao acordo pontual; só existe com ele ligado. A regra é `core/intents/classify-one-time`. */
export const classifyOneTimeExtension: OperationExtension<"CLASSIFY_ONE_TIME"> = {
    key: "CLASSIFY_ONE_TIME",
    flow: { addSteps: [], offerAt: ["details", "classification"] },
    offer: CATEGORY_OPTION,
    steps: {},
};
