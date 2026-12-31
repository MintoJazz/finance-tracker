/** Cartão (`Balance` CREDIT + `Agreement` + regras + limites) e despesas iniciais. */
import { civilToLocalNoon, civilToUtcDate } from "@/lib/civil-date";
import { BalanceType, CycleFrequency, MovementDirection } from "../../generated/prisma/enums";
import type { SeedPrisma } from "../types";
import { at } from "../utils/timeline";
import {
  buildAmountEntry,
  createSettlement,
  type AmountEntryInput,
  type CycleRuleInput,
} from "./agreement.factory";
import { createDirectEntry } from "./entry.factory";
import type { ContextScope } from "./types";

export interface CreditCardInput {
  name: string;
  limit: number;
  closingDay: number;
  dueDay: number;
  isArchived?: boolean;
  /** Dia civil "YYYY-MM-DD". */
  startsAt: string;
  endsAt?: string | null;
  extraRules?: CycleRuleInput[];
  /** Histórico de limite; substitui o limite inicial derivado de `limit`. */
  limitEntries?: AmountEntryInput[];
  initialExpenses?: Array<{
    description: string;
    amount: number;
    date?: string;
    competanceDate?: string;
    categoryId?: number;
  }>;
}

export function buildCreditCard(scope: ContextScope, input: CreditCardInput) {
  const startsAt = civilToUtcDate(input.startsAt);

  return {
    contextId: scope.contextId,
    name: input.name,
    balanceType: BalanceType.CREDIT,
    removedAt: input.isArchived ? new Date() : null,
    agreement: {
      create: {
        startsAt,
        endsAt: input.endsAt ? civilToUtcDate(input.endsAt) : null,
        isActive: true,
        frequency: input.extraRules?.[0]?.frequency ?? CycleFrequency.MONTHLY,
        interval: input.extraRules?.[0]?.interval ?? 1,
        rules: {
          create: [
            { closingDay: input.closingDay, dueDay: input.dueDay, effectiveFrom: startsAt },
            ...(input.extraRules?.map((rule) => ({
              closingDay: rule.closingDay ?? input.closingDay,
              dueDay: rule.dueDay,
              effectiveFrom: civilToUtcDate(rule.effectiveFrom),
            })) ?? []),
          ],
        },
        amountEntries: {
          create: input.limitEntries?.length
            ? input.limitEntries.map((entry) => buildAmountEntry(entry, "Ajuste de Limite"))
            : [
                {
                  amount: input.limit,
                  effectiveAt: civilToLocalNoon(input.startsAt),
                  reason: "Limite Inicial",
                },
              ],
        },
      },
    },
  };
}

export async function createCreditCard(
  prisma: SeedPrisma,
  scope: ContextScope,
  input: CreditCardInput
) {
  const card = await prisma.balance.create({ data: buildCreditCard(scope, input) });

  for (const expense of input.initialExpenses ?? []) {
    await createDirectEntry(prisma, {
      balanceId: card.id,
      counterpartBalanceId: expense.categoryId,
      description: expense.description,
      amount: expense.amount,
      direction: MovementDirection.DEBIT,
      date: expense.date,
      competanceDate: expense.competanceDate ?? expense.date,
    });
  }

  return card;
}

export async function createCreditCards(
  prisma: SeedPrisma,
  scope: ContextScope,
  inputs: CreditCardInput[]
) {
  const cards = [];
  for (const input of inputs) cards.push(await createCreditCard(prisma, scope, input));
  return cards;
}

/**
 * Paga a fatura da janela `from`..`to` pelo que o razão tem nela, ou só `amount`. Rode depois das compras.
 * Fatura sem saldo não gera pagamento e devolve `null`.
 */
export async function payInvoice(
  prisma: SeedPrisma,
  input: {
    walletId: number;
    cardId: number;
    from: string;
    to: string;
    paidOn: string;
    amount?: number;
    description?: string;
  }
) {
  const { _sum } = await prisma.movement.aggregate({
    where: {
      balanceId: input.cardId,
      entry: { competanceDate: { gte: at(input.from, "00:00"), lte: at(input.to, "23:59") } },
    },
    _sum: { amount: true },
  });
  const debt = -(_sum.amount ?? 0);
  if (debt <= 0) return null;

  return createSettlement(prisma, {
    walletBalanceId: input.walletId,
    commitmentBalanceId: input.cardId,
    description: input.description ?? "Pagamento de fatura",
    amount: input.amount ?? debt,
    dueDate: at(input.paidOn),
    competanceDate: at(input.to, "00:00"),
  });
}
