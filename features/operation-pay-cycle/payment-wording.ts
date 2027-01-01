import type { OperationNature } from "@/domain/operations/models/operation-draft.schema";

const PAY = {
    stepDescription: "Diga se pagou a conta toda ou só uma parte, e quando.",
    amountTitle: "Valor do pagamento",
    dateTitle: "Data do pagamento",
    dateQuestion: "Quando você pagou",
    account: "Meio de pagamento",
    missing: "Falta pagar",
    now: "Pagando agora",
    settleAll: "Quitar tudo",
    empty: "Digite quanto você pagou",
    summaryTitle: "Pagamento de Ciclo",
    submit: "Registrar pagamento",
};

export type PaymentWording = typeof PAY;

const RECEIVE: PaymentWording = {
    stepDescription: "Diga se recebeu a conta toda ou só uma parte, e quando.",
    amountTitle: "Valor do recebimento",
    dateTitle: "Data do recebimento",
    dateQuestion: "Quando você recebeu",
    account: "Meio de recebimento",
    missing: "Falta receber",
    now: "Recebendo agora",
    settleAll: "Receber tudo",
    empty: "Digite quanto você recebeu",
    summaryTitle: "Recebimento de Ciclo",
    submit: "Registrar recebimento",
};

/** Os textos do pagamento e do recebimento de um ciclo: as telas são as mesmas. */
export const paymentWording = (nature: OperationNature | undefined): PaymentWording => (nature === "RECEIVE" ? RECEIVE : PAY);
