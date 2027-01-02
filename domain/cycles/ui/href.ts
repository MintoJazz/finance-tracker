const RECURRENCE_CYCLE_PATH = "/planner/recurrence";

/** O formulário da conta do ciclo vencido sem registro: "ainda vou pagar" ou "ainda vou receber". */
export const cycleBillHref = (recurrenceId: number, from: string): string => `${RECURRENCE_CYCLE_PATH}/${recurrenceId}/bill/${from}`;

/** Abre por cima do planner e do drawer do ciclo, sem fechá-los (`keepOpenPaths`). */
export const CYCLE_BILL_PATHS = [RECURRENCE_CYCLE_PATH];

const INVOICE_PATH = "/planner/invoice";

/** O formulário do total de uma fatura. */
export const invoiceAmountHref = (cardId: number, from: string): string => `${INVOICE_PATH}/${cardId}/amount/${from}`;

/** Abre por cima do planner e da página do cartão, sem fechar o que está aberto (`keepOpenPaths`). */
export const INVOICE_AMOUNT_PATHS = [INVOICE_PATH];
