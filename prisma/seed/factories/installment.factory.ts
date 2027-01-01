/** Parcelamento (`Balance` INSTALLMENT + `Agreement` finito). Na fatura, todas as parcelas nascem lançadas; mês a mês, só as pagas (`DEC-045`). */
import { BalanceType, SettlementMode } from "../../generated/prisma/enums";
import { toCivilString } from "@/lib/civil-date";
import type { SeedPrisma } from "../types";
import { addCivilMonths, at } from "../utils/timeline";
import { createAccrual, createAgreement, createSettlement } from "./agreement.factory";
import { createTransfer } from "./entry.factory";
import type { Appearance, ContextScope } from "./types";

export interface InstallmentInput {
  name: string;
  /** `null` só mês a mês e sem nada lançado. */
  categoryId: number | null;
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
  /** Índices 0-based das parcelas já pagas (apenas mês a mês). Parcela futura é paga hoje, adiantada. */
  paidIndices?: number[];
  /** Índices 0-based das parcelas lançadas sem estarem pagas: pagas em parte, ou criadas antes de `DEC-045` (apenas mês a mês). */
  postedIndices?: number[];
  /** Carteira sugerida ao pagar cada parcela (apenas mês a mês). */
  suggestedWalletId?: number;
  /** Arquiva o parcelamento após gravar os lançamentos (DIR-DB-011). */
  isArchived?: boolean;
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
    paymentMethods: input.suggestedWalletId ? [{ balanceId: input.suggestedWalletId }] : [],
  });

  const today = toCivilString(new Date());
  const paidSet = new Set(input.paidIndices ?? []);
  const postedSet = new Set([...paidSet, ...(input.postedIndices ?? [])]);

  for (const [k, amount] of input.amounts.entries()) {
    if (input.cardId == null && !postedSet.has(k)) continue;
    if (input.categoryId === null) throw new Error(`Parcelamento "${input.name}" não pode lançar parcela sem categoria.`);
    const isoNoon = at(dates[k]);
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
        dueDate: at(dates[k] > today ? today : dates[k]),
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
