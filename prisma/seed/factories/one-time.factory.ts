/** Acordo pontual (`DEC-035`): conta com contrato de vencimento único, lançada só ao pagar (`DEC-039`). */
import { BalanceType, CycleFrequency } from "../../generated/prisma/enums";
import type { SeedPrisma } from "../types";
import { at } from "../utils/timeline";
import { createAccrual, createAgreement, type CommitmentNature } from "./agreement.factory";
import type { ContextScope } from "./types";

export interface OneTimeInput {
  name: string;
  /** Padrão: PAY. */
  nature?: CommitmentNature;
  /** Sem ele, é informado ao pagar. */
  amount?: number;
  /** Dia civil "YYYY-MM-DD". */
  dueDate: string;
  /** `null`: escolhida ao pagar. */
  categoryId: number | null;
  /** Lança a conta: para quem será pago em seguida ou imita o que foi criado antes de `DEC-039`. */
  isPosted?: boolean;
  /** Carteira ou cartão sugerido; não movimenta nada. */
  paymentMethodId?: number;
}

export async function createOneTime(prisma: SeedPrisma, scope: ContextScope, input: OneTimeInput) {
  const { name, nature = "PAY", amount, dueDate, categoryId, isPosted } = input;
  const account = await createAgreement(prisma, scope, {
    name,
    balanceType: nature === "PAY" ? BalanceType.PAYABLE : BalanceType.RECEIVABLE,
    categoryId,
    amount,
    startsAt: dueDate,
    endsAt: dueDate,
    rules: [
      { effectiveFrom: dueDate, frequency: CycleFrequency.ONCE, dueDay: Number(dueDate.slice(8)) },
    ],
    paymentMethods: input.paymentMethodId ? [{ balanceId: input.paymentMethodId }] : [],
  });
  if (!isPosted) return { ...account, accrualId: null };
  if (categoryId === null || amount === undefined) throw new Error(`${name}: a conta lançada precisa de categoria e valor.`);

  const accrual = await createAccrual(prisma, {
    commitmentBalanceId: account.id,
    categoryBalanceId: categoryId,
    description: name,
    amount,
    dueDate: at(dueDate),
    nature,
  });

  return { ...account, accrualId: accrual.id };
}
