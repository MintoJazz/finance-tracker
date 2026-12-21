/** Parcelamento (`Balance` INSTALLMENT + `Agreement` finito + parcelas ACCRUAL / TRANSFER / SETTLEMENT). */
import { BalanceType, SettlementMode } from "../../generated/prisma/enums";
import type { SeedPrisma } from "../types";
import { createAccrual, createAgreement, createSettlement } from "./agreement.factory";
import { createTransfer } from "./entry.factory";
import type { Appearance, ContextScope } from "./types";

export interface InstallmentInput {
  name: string;
  categoryId: number;
  appearance?: Appearance;
  /** Dia civil da 1ª parcela ("YYYY-MM-DD"). As demais avançam mês a mês com clamping. */
  firstDueDate: string;
  /** Valores em centavos de cada parcela (na ordem 1..N). */
  amounts: number[];
  /** Cartão de crédito (em fatura). Omita ou passe `null` para parcelamento mês a mês. */
  cardId?: number | null;
  /** Troca de cartão: da parcela `fromIndex` (0-based) em diante, a fatura é a de `cardId`. */
  cardChange?: { fromIndex: number; cardId: number };
  /** Carteira usada para liquidar parcelas pagas (apenas mês a mês). */
  settlementWalletId?: number;
  /** Índices 0-based das parcelas já pagas (apenas mês a mês). */
  paidIndices?: number[];
  /** Arquiva o parcelamento após gravar os lançamentos (DIR-DB-011). */
  isArchived?: boolean;
}

/** Avança `months` a partir de "YYYY-MM-DD" mantendo o dia (com clamp ao último dia do mês). */
function addCivilMonths(firstDate: string, months: number): string {
  const [year, month, day] = firstDate.split("-").map(Number);
  const target = new Date(Date.UTC(year, month - 1 + months, 1));
  const lastDay = new Date(Date.UTC(target.getUTCFullYear(), target.getUTCMonth() + 1, 0)).getUTCDate();
  const clamped = Math.min(day, lastDay);
  const y = String(target.getUTCFullYear()).padStart(4, "0");
  const m = String(target.getUTCMonth() + 1).padStart(2, "0");
  const d = String(clamped).padStart(2, "0");
  return `${y}-${m}-${d}`;
}

export async function createInstallment(
  prisma: SeedPrisma,
  scope: ContextScope,
  input: InstallmentInput
) {
  const total = input.amounts.length;
  if (total === 0) throw new Error(`Parcelamento "${input.name}" precisa de ao menos 1 parcela.`);

  const dates = input.amounts.map((_, k) => addCivilMonths(input.firstDueDate, k));
  const firstDate = dates[0];
  const lastDate = dates[total - 1];
  const dueDay = Number(firstDate.slice(8, 10));
  const baseAmount = input.amounts[0];
  const lastAmount = input.amounts[total - 1];

  const amountEntries = [
    { amount: baseAmount, effectiveAt: firstDate, reason: "Valor da parcela" },
    ...(lastAmount > baseAmount
      ? [
          {
            amount: lastAmount - baseAmount,
            effectiveAt: lastDate,
            reason: "Ajuste da última parcela (resto da divisão)",
          },
        ]
      : []),
  ];

  const installment = await createAgreement(prisma, scope, {
    name: input.name,
    balanceType: BalanceType.INSTALLMENT,
    categoryId: input.categoryId,
    appearance: input.appearance,
    startsAt: firstDate,
    endsAt: lastDate,
    rules: [{ effectiveFrom: firstDate, dueDay }],
    amountEntries,
  });

  const paidSet = new Set(input.paidIndices ?? []);

  for (const [k, amount] of input.amounts.entries()) {
    const isoNoon = `${dates[k]}T12:00:00Z`;
    const description = `${input.name} (${k + 1}/${total})`;

    await createAccrual(prisma, {
      commitmentBalanceId: installment.id,
      categoryBalanceId: input.categoryId,
      description,
      amount,
      dueDate: isoNoon,
    });

    if (input.cardId != null) {
      const cardId =
        input.cardChange && k >= input.cardChange.fromIndex ? input.cardChange.cardId : input.cardId;
      await createTransfer(prisma, {
        fromBalanceId: cardId,
        toBalanceId: installment.id,
        description,
        amount,
        date: isoNoon,
      });
    } else if (paidSet.has(k) && input.settlementWalletId != null) {
      await createSettlement(prisma, {
        walletBalanceId: input.settlementWalletId,
        commitmentBalanceId: installment.id,
        description: `Pagamento ${description}`,
        amount,
        dueDate: isoNoon,
        competanceDate: isoNoon,
      });
    }
  }

  // Regra de baixa: uma versão por cartão, a partir da 1ª parcela que aponta para ele (DIR-DB-050)
  if (input.cardId != null) {
    const versions = [{ cardId: input.cardId, date: firstDate }];
    if (input.cardChange) {
      versions.push({ cardId: input.cardChange.cardId, date: dates[input.cardChange.fromIndex] });
    }
    await prisma.settlementRule.createMany({
      data: versions.map((version) => ({
        agreementId: installment.id,
        destinationBalanceId: version.cardId,
        mode: SettlementMode.AUTO,
        effectiveFrom: new Date(`${version.date}T00:00:00Z`),
      })),
    });
  }

  if (input.isArchived) {
    await prisma.balance.update({
      where: { id: installment.id },
      data: { removedAt: new Date(Date.now() + 1000) },
    });
  }

  return installment;
}
