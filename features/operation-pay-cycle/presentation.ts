import type { OperationExtension } from "@/domain/operations/ui/extension.types";

/**
 * A extensão de pagar um ciclo: só o cartão da revisão. Os passos são os da base (data, conta e valor), e
 * ela não é oferecida em nenhum: abre pelo endereço. A regra é `core/intents/pay-cycle`.
 */
export const payCycleExtension: OperationExtension<"PAY_CYCLE"> = {
    key: "PAY_CYCLE",
    flow: { addSteps: [] },
    steps: {},
    summary: ({ nature, base, intents }) => {
        const slice = intents?.PAY_CYCLE;
        if (!slice) return null;
        return {
            id: "summary.pay-cycle",
            order: 900,
            title: nature === "RECEIVE" ? "Recebimento de Ciclo" : "Pagamento de Ciclo",
            icon: "CalendarCheck",
            rows: [
                { id: "agreement", label: "Acordo", value: { kind: "text", text: base?.description?.trim() || "Sem nome" } },
                { id: "from", label: "Início do ciclo", value: { kind: "date", iso: slice.cycle.from } },
                ...(slice.remaining > 0 ? [{ id: "remaining", label: "Falta neste ciclo", value: { kind: "money" as const, cents: slice.remaining } }] : []),
            ],
        };
    },
};
