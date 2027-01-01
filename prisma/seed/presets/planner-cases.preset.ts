/**
 * Casos de borda do planner, dos acordos pontuais e dos parcelamentos (perfil `dev`). `due` e `paidOn` são
 * dias a partir da carga. `status` é a situação esperada no dia da carga, conferida por `npm run check:seed`;
 * `null` é o ciclo que não pode aparecer.
 */
import type { CycleStatus } from "@/domain/cycles/models/cycle-primitives.schema";
import type { InstallmentItemStatus } from "@/domain/installments/models/installment.schema";
import type { CommitmentNature } from "../factories/agreement.factory";

export interface CycleCase {
  name: string;
  nature?: CommitmentNature;
  due: number;
  status: CycleStatus | null;
  /** Só a conta, sem pagamento, quando não há `paid`. Nada registrado: `unrecorded`. */
  unrecorded?: true;
  /** A pessoa confirmou hoje que não houve cobrança. */
  waived?: true;
  /** Centavos já pagos ou recebidos. */
  paid?: number;
  paidOn?: number;
}

export const CASE_AMOUNT = 20000;
const PART = 7500;

/** Situações que valem tanto para um ciclo de recorrência quanto para um acordo pontual. */
const cycleStates = (label: string): CycleCase[] => [
  { name: `${label} em atraso`, due: -2, status: "OVERDUE" },
  { name: `${label} em atraso, pago em parte`, due: -1, paid: PART, paidOn: 0, status: "OVERDUE" },
  { name: `${label} que vence hoje`, due: 0, status: "PENDING" },
  { name: `${label} que vence amanhã, pago em parte`, due: 1, paid: PART, paidOn: 0, status: "PARTIAL" },
  { name: `${label} a vencer`, due: 2, status: "PENDING" },
  { name: `${label} pago no dia`, due: -1, paid: CASE_AMOUNT, paidOn: -1, status: "PAID" },
  { name: `${label} pago com atraso`, due: -3, paid: CASE_AMOUNT, paidOn: 0, status: "PAID" },
  { name: `${label} pago adiantado`, due: 3, paid: CASE_AMOUNT, paidOn: -1, status: "PAID" },
  { name: `${label} a receber em atraso`, nature: "RECEIVE", due: -2, status: "OVERDUE" },
  { name: `${label} a receber amanhã`, nature: "RECEIVE", due: 1, status: "PENDING" },
  { name: `${label} recebido em parte`, nature: "RECEIVE", due: 2, paid: PART, paidOn: 0, status: "PARTIAL" },
  { name: `${label} recebido`, nature: "RECEIVE", due: -1, paid: CASE_AMOUNT, paidOn: 0, status: "PAID" },
];

export const PLANNER_CASE_USER = {
  name: "Paula Planner",
  email: "planner@teste.com",
  defaultContextName: "Casos de borda do planner",
} as const;

export const PLANNER_CASES = {
  recurrences: [
    ...cycleStates("Mensal"),
    { name: "Mensal sem registro, a confirmar", due: -1, unrecorded: true, status: "UNRECORDED" },
    { name: "Mensal a receber sem registro", nature: "RECEIVE", due: -2, unrecorded: true, status: "UNRECORDED" },
    { name: "Mensal sem cobrança", due: -2, unrecorded: true, waived: true, status: "WAIVED" },
    { name: "Mensal sem recebimento", nature: "RECEIVE", due: -1, unrecorded: true, waived: true, status: "WAIVED" },
  ] satisfies CycleCase[],
  /** Sem categoria nem registro: a categoria é pedida ao pagar. */
  uncategorized: { name: "Mensal sem categoria, a confirmar", due: -1, status: "UNRECORDED" },
  /** Venceu ontem, mas foi cadastrada hoje: não é pendência. */
  registeredToday: { name: "Mensal cadastrada depois do vencimento", due: -1, status: null },
  /** Desativada: o ciclo com registro continua; o sem registro some. */
  disabledRecorded: { name: "Mensal desativada com conta lançada", due: -1, status: "OVERDUE" },
  disabledEmpty: { name: "Mensal desativada sem registro", due: -1, status: null },
  /** Janela aberta, sem lançamento. */
  open: { name: "Mensal com a janela aberta", status: "OPEN" },
  /** Janela fechada anteontem, vence em três dias, sem lançamento. */
  closed: { name: "Mensal fechada, à espera da conta", due: 3, status: "PENDING" },
  /** Sem valor definido: o ciclo aparece sem número e fica fora dos totais. */
  withoutAmount: {
    closed: { name: "Mensal sem valor, à espera da conta", due: 3, status: "PENDING" },
    unrecorded: { name: "Mensal sem valor, a confirmar", due: -1, status: "UNRECORDED" },
  },
  /** Começa no mês que vem. */
  projected: { name: "Mensal que começa no mês que vem", status: "PROJECTED" },
  /** Um ciclo em cada fatura: paga, vencida e aberta. O atraso é cobrado na linha da fatura. */
  onCard: {
    name: "Mensal paga no cartão",
    card: "Cartão do planner",
    cycles: [
      { invoice: -2, status: "PAID", invoiceStatus: "PAID" },
      { invoice: -1, status: "TRANSFERRED", invoiceStatus: "OVERDUE" },
      { invoice: 0, status: "TRANSFERRED", invoiceStatus: "PENDING" },
    ],
  },
} as const;

export const ONE_TIME_CASE_USER = {
  name: "Otávio Pontual",
  email: "pontuais@teste.com",
  defaultContextName: "Casos de borda de acordos pontuais",
} as const;

export const ONE_TIME_CASES = {
  states: cycleStates("Pontual"),
  onWallet: { name: "Pontual com carteira sugerida", due: 5, status: "PENDING" },
  onCard: { name: "Pontual com cartão sugerido", due: 5, status: "PENDING" },
  archivedWallet: { name: "Pontual com carteira arquivada", due: 5, status: "PENDING" },
  archivedCategory: { name: "Pontual em categoria arquivada", due: 5, status: "PENDING" },
  /** Antigo, mudou de valor e de data: a conta foi estornada e lançada de novo. */
  edited: { name: "Pontual editado", from: 1, due: 8, status: "PENDING" },
  uncategorized: { name: "Pontual sem categoria", due: 5, status: "PENDING" },
  /** Sem valor definido: fica fora dos totais, e atrasa como os outros. */
  withoutAmount: { name: "Pontual sem valor", due: 5, status: "PENDING" },
  withoutAmountLate: { name: "Pontual sem valor, vencido", due: -2, status: "OVERDUE" },
  /** Criado antes de `DEC-039`: a conta já está lançada. */
  posted: { name: "Pontual antigo, já lançado", due: 6, status: "PENDING" },
  cancelled: { name: "Pontual cancelado", due: 4, status: null },
  paidOnCard: { name: "Pontual pago no cartão", due: -1, status: "TRANSFERRED" },
  yearEnd: { name: "Pontual no último dia do ano", status: "PENDING" },
  newYear: { name: "Pontual no primeiro dia do ano que vem", status: "PENDING" },
  /** Dia 29 em ano bissexto, 28 nos demais. */
  leapDay: { name: "Pontual no fim de fevereiro", status: "PENDING" },
} as const;

export const INSTALLMENT_CASE_USER = {
  name: "Inês Parcelas",
  email: "parcelas@teste.com",
  defaultContextName: "Casos de borda de parcelamentos",
} as const;

interface InstallmentCase {
  name: string;
  status: InstallmentItemStatus;
  /** Parcelas pagas do total. */
  paid: number;
  total: number;
}

export const INSTALLMENT_CASES = {
  single: { name: "Parcela única", status: "ACTIVE", paid: 0, total: 1 },
  partial: { name: "Carnê com parcela paga em parte", status: "ACTIVE", paid: 1, total: 3 },
  partialLate: { name: "Carnê atrasado, pago em parte", status: "OVERDUE", paid: 1, total: 3 },
  prepaid: { name: "Carnê quitado adiantado", status: "PAID", paid: 3, total: 3 },
  onWallet: { name: "Carnê com carteira sugerida", status: "ACTIVE", paid: 0, total: 3 },
  archivedWallet: { name: "Carnê com carteira arquivada", status: "ACTIVE", paid: 0, total: 3 },
  noCategory: { name: "Carnê sem categoria", status: "ACTIVE", paid: 0, total: 3 },
  posted: { name: "Carnê lançado na criação", status: "ACTIVE", paid: 0, total: 3 },
  day31: { name: "Carnê no dia 31", status: "PAID", paid: 3, total: 3 },
  long: { name: "Financiamento em 24 vezes", status: "ACTIVE", paid: 11, total: 24 },
  lastInvoice: { name: "Última parcela na fatura aberta", status: "ACTIVE", paid: 2, total: 3 },
  invoiceLate: { name: "Compra em fatura vencida", status: "OVERDUE", paid: 0, total: 3 },
  invoicePartial: { name: "Compra em fatura paga em parte", status: "OVERDUE", paid: 0, total: 2 },
} as const satisfies Record<string, InstallmentCase>;
