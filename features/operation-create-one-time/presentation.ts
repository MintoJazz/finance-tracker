import { CalendarClock } from "lucide-react";
import { CATEGORY_OPTION, NO_CATEGORY_TEXT } from "@/domain/categories/ui/blocks/category-classification/optional-classification";
import { AMOUNT_OPTION, NO_AMOUNT_TEXT } from "@/domain/agreements/ui/components/amount-option";
import { NO_PAYMENT_METHOD_TEXT, PAYMENT_METHOD_OPTION } from "@/domain/operations/ui/components/payment-method-option";
import { buildBaseSummary, type SummaryRow } from "@/domain/operations/core/summary";
import type { OperationExtension } from "@/domain/operations/ui/extension.types";

/** O que muda no texto das linhas da base: a data é a prevista, e o meio de pagamento é só sugestão. */
const LABELS: Record<string, string> = { amount: "Valor", dueDate: "Data prevista", account: "Meio de pagamento sugerido" };

/** Em todas as etapas do lançamento. */
const EVERYWHERE = ["description", "amount", "account", "date", "classification"];

const laterRow = (id: string, label: string, text: string): SummaryRow => ({ id, label, value: { kind: "text", text } });

/**
 * A extensão do acordo pontual, que nas telas é "Marcar lançamento": não tem etapa nem campo próprio, só a opção nas etapas do lançamento e o
 * cartão da revisão. A regra é `core/intents/create-one-time`.
 */
export const createOneTimeExtension: OperationExtension<"CREATE_ONE_TIME"> = {
    key: "CREATE_ONE_TIME",
    flow: { addSteps: [], offerAt: EVERYWHERE, takesOver: true },
    offer: { label: "Marcar lançamento", icon: CalendarClock, description: "Cria uma conta a pagar ou a receber para o dia escolhido, em vez de lançar agora." },
    steps: {},
    replacesBaseSummary: true,
    heading: ({ nature }) => ({
        title: "Marcar lançamento",
        description: `Cria uma conta a ${nature === "RECEIVE" ? "receber" : "pagar"} para o dia escolhido, em vez de lançar agora.`,
        submitText: "Marcar lançamento",
    }),
    summary: (draft, options) => {
        if (!draft.intents?.CREATE_ONE_TIME) return null;
        const isPay = draft.nature !== "RECEIVE";
        // O que ficou para a hora de pagar: a linha diz isso, sem etapa para editar.
        const later = [
            ...(draft.intents.SET_ONE_TIME_AMOUNT != null ? [] : [{ part: "amount" as const, row: laterRow("amount", "Valor", NO_AMOUNT_TEXT) }]),
            ...(draft.intents.SUGGEST_PAYMENT_METHOD != null ? [] : [{ part: "account" as const, row: laterRow("account", "Meio de pagamento", NO_PAYMENT_METHOD_TEXT) }]),
            ...(draft.intents.CLASSIFY_ONE_TIME != null ? [] : [{ part: "classification" as const, row: laterRow("classification", "Categoria", NO_CATEGORY_TEXT) }]),
        ];
        const { rows, order } = buildBaseSummary(draft, options, new Set(later.map(({ part }) => part)));
        return {
            id: "summary.create-one-time",
            order,
            title: "Lançamento marcado",
            icon: "CalendarClock",
            badge: { label: isPay ? "A pagar" : "A receber", tone: isPay ? "danger" : "success" },
            rows: [
                ...rows.map((row): SummaryRow => ({ ...row, label: LABELS[row.id] ?? row.label })),
                ...later.map(({ row }) => row),
            ],
        };
    },
};

/** A pílula que traz a categoria de volta ao acordo pontual; só existe com ele ligado. A regra é `core/intents/classify-one-time`. */
export const classifyOneTimeExtension: OperationExtension<"CLASSIFY_ONE_TIME"> = {
    key: "CLASSIFY_ONE_TIME",
    flow: { addSteps: [], offerAt: ["description", "date", "classification"] },
    offer: { ...CATEGORY_OPTION, isMobileOnly: true },
    steps: {},
};

/** A pílula que traz o meio de pagamento de volta ao acordo pontual, como sugestão. A regra é `core/intents/suggest-payment-method`. */
export const suggestPaymentMethodExtension: OperationExtension<"SUGGEST_PAYMENT_METHOD"> = {
    key: "SUGGEST_PAYMENT_METHOD",
    flow: { addSteps: [], offerAt: EVERYWHERE },
    offer: { ...PAYMENT_METHOD_OPTION, isMobileOnly: true },
    steps: {},
};

/** A pílula que traz o valor de volta ao acordo pontual. A regra é `core/intents/set-one-time-amount`. */
export const setOneTimeAmountExtension: OperationExtension<"SET_ONE_TIME_AMOUNT"> = {
    key: "SET_ONE_TIME_AMOUNT",
    flow: { addSteps: [], offerAt: EVERYWHERE },
    offer: { ...AMOUNT_OPTION, isMobileOnly: true },
    steps: {},
};
