/** Contrato (`Balance` + `Agreement` + regras de ciclo + valores) e os lançamentos dele. */
import { civilToLocalNoon, civilToUtcDate } from "@/lib/civil-date";
import { BalanceType, CycleFrequency, EntryType, SettlementMode } from "../../generated/prisma/enums";
import type { SeedPrisma } from "../types";
import { createEntry, credit, debit, entryDates } from "./entry.factory";
import type { Appearance, ContextScope } from "./types";

export interface CycleRuleInput {
  /** Dia civil "YYYY-MM-DD". */
  effectiveFrom: string;
  frequency?: CycleFrequency;
  interval?: number;
  closingDay?: number | null;
  closingMonth?: number | null;
  dueDay: number;
  dueMonth?: number | null;
}

export interface AmountEntryInput {
  amount: number;
  /** Dia civil "YYYY-MM-DD". */
  effectiveAt: string;
  reason?: string;
}

export interface AgreementInput {
  name: string;
  /** Padrão: PAYABLE. */
  balanceType?: BalanceType;
  /** Subcategoria padrão (ou a obrigação pai, no caso de repasse); `null`: escolhida ao pagar. */
  categoryId: number | null;
  appearance?: Appearance;
  /** Valor inicial; ignorado quando há `amountEntries`. */
  amount?: number;
  amountEntries?: AmountEntryInput[];
  /** Dia civil "YYYY-MM-DD". */
  startsAt: string;
  endsAt?: string | null;
  isActive?: boolean;
  isArchived?: boolean;
  /**
   * Dia civil do cadastro; padrão: o da carga. O planner só trata como pendência o ciclo sem registro
   * que venceu a partir dele (DIR-DOM-042).
   */
  registeredAt?: string;
  /** Meio de pagamento sugerido (DIR-DB-050): uma versão por troca; a primeira vale desde o início. */
  paymentMethods?: Array<{ balanceId: number; effectiveFrom?: string }>;
  rules: CycleRuleInput[];
}

export function buildAmountEntry(input: AmountEntryInput, defaultReason: string) {
  return {
    amount: input.amount,
    // `effectiveAt` é `DateTime`: meio-dia local, para o dia civil não virar na leitura.
    effectiveAt: civilToLocalNoon(input.effectiveAt),
    reason: input.reason ?? defaultReason,
  };
}

function buildInitialAmounts(input: AgreementInput) {
  if (input.amountEntries?.length) {
    return input.amountEntries.map((entry) => buildAmountEntry(entry, "Ajuste de Valor"));
  }
  if (input.amount === undefined) return [];
  return [
    buildAmountEntry({ amount: input.amount, effectiveAt: input.startsAt }, "Valor Inicial"),
  ];
}

export function buildAgreement(scope: ContextScope, input: AgreementInput) {
  const createdAt = input.registeredAt ? civilToLocalNoon(input.registeredAt) : undefined;

  return {
    createdAt,
    contextId: scope.contextId,
    name: input.name,
    balanceType: input.balanceType ?? BalanceType.PAYABLE,
    parentId: input.categoryId,
    appearance: input.appearance
      ? {
          create: {
            icon: input.appearance.icon ?? null,
            color: input.appearance.color ?? null,
          },
        }
      : undefined,
    removedAt: input.isArchived ? new Date() : null,
    agreement: {
      create: {
        createdAt,
        startsAt: civilToUtcDate(input.startsAt),
        endsAt: input.endsAt ? civilToUtcDate(input.endsAt) : null,
        isActive: input.isActive ?? true,
        frequency: input.rules[0]?.frequency ?? CycleFrequency.MONTHLY,
        interval: input.rules[0]?.interval ?? 1,
        rules: {
          create: input.rules.map((rule) => ({
            effectiveFrom: civilToUtcDate(rule.effectiveFrom),
            closingDay: rule.closingDay ?? null,
            closingMonth: rule.closingMonth ?? null,
            dueDay: rule.dueDay,
            dueMonth: rule.dueMonth ?? null,
          })),
        },
        amountEntries: { create: buildInitialAmounts(input) },
        settlementRules: {
          create: (input.paymentMethods ?? []).map((method) => ({
            destinationBalanceId: method.balanceId,
            mode: SettlementMode.AUTO,
            effectiveFrom: civilToUtcDate(method.effectiveFrom ?? input.startsAt),
          })),
        },
      },
    },
  };
}

export function createAgreement(prisma: SeedPrisma, scope: ContextScope, input: AgreementInput) {
  return prisma.balance.create({
    data: buildAgreement(scope, input),
    include: { agreement: { include: { rules: true } } },
  });
}

export async function createAgreements(
  prisma: SeedPrisma,
  scope: ContextScope,
  inputs: AgreementInput[]
) {
  const agreements = [];
  for (const input of inputs) agreements.push(await createAgreement(prisma, scope, input));
  return agreements;
}

/** Agreement de ocorrência única para um saldo que já existe (contas de cobrança). */
export async function ensurePunctualAgreement(
  prisma: SeedPrisma,
  balanceId: number,
  amount: number,
  date: Date
) {
  if (await prisma.agreement.findUnique({ where: { balanceId } })) return;

  await prisma.agreement.create({
    data: {
      balanceId,
      startsAt: date,
      endsAt: date,
      isActive: true,
      frequency: CycleFrequency.ONCE,
      interval: 1,
      rules: { create: { effectiveFrom: date, dueDay: date.getDate(), closingDay: null } },
      amountEntries: { create: { amount, effectiveAt: date, reason: "Valor da Cobrança" } },
    },
  });
}

export function addAmountDelta(
  prisma: SeedPrisma,
  input: { balanceId: number } & AmountEntryInput
) {
  return prisma.agreementAmountEntry.create({
    data: {
      agreementId: input.balanceId,
      amount: input.amount,
      effectiveAt: civilToLocalNoon(input.effectiveAt),
      reason: input.reason,
    },
  });
}

/** Lado do compromisso: a pagar (padrão) ou a receber, que inverte as pernas. */
export type CommitmentNature = "PAY" | "RECEIVE";

/** Troca ou define depois o meio de pagamento sugerido de um acordo (DIR-DB-050). */
export function suggestPaymentMethod(
  prisma: SeedPrisma,
  input: { agreementId: number; balanceId: number; effectiveFrom: string }
) {
  return prisma.settlementRule.create({
    data: {
      agreementId: input.agreementId,
      destinationBalanceId: input.balanceId,
      mode: SettlementMode.AUTO,
      effectiveFrom: civilToUtcDate(input.effectiveFrom),
    },
  });
}

const movedLines = (
  outOf: number,
  into: number,
  { amount, nature }: { amount: number; nature?: CommitmentNature }
) =>
  nature === "RECEIVE"
    ? [debit(into, amount), credit(outOf, amount)]
    : [debit(outOf, amount), credit(into, amount)];

/** Provisão do ciclo (ACCRUAL): a obrigação fica devendo e a subcategoria recebe a despesa. */
export function createAccrual(
  prisma: SeedPrisma,
  input: {
    commitmentBalanceId: number;
    categoryBalanceId: number;
    description: string;
    amount: number;
    dueDate: string;
    competanceDate?: string;
    nature?: CommitmentNature;
  }
) {
  return createEntry(prisma, {
    description: input.description,
    type: EntryType.ACCRUAL,
    ...entryDates(input.dueDate, input.competanceDate),
    lines: movedLines(input.commitmentBalanceId, input.categoryBalanceId, input),
  });
}

/**
 * Liquidação (SETTLEMENT): sai da carteira na data do pagamento e abate a obrigação
 * na competência do ciclo.
 */
export function createSettlement(
  prisma: SeedPrisma,
  input: {
    walletBalanceId: number;
    commitmentBalanceId: number;
    description: string;
    amount: number;
    dueDate: string;
    competanceDate?: string;
    nature?: CommitmentNature;
  }
) {
  return createEntry(prisma, {
    description: input.description,
    type: EntryType.SETTLEMENT,
    ...entryDates(input.dueDate, input.competanceDate),
    lines: movedLines(input.walletBalanceId, input.commitmentBalanceId, input),
  });
}
