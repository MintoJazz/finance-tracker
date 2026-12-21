import { SettlementMode } from "../../generated/prisma/enums";
import { createSettlement } from "../factories/agreement.factory";
import { createInstallment } from "../factories/installment.factory";
import { ANA_AGREEMENTS, ANA_CATEGORIES, ANA_CREDIT_CARDS, ANA_USER, ANA_WALLETS } from "../keys";
import type { SeedModule } from "../types";

export const anaInstallmentsModule: SeedModule = {
  name: "ana-installments",
  profiles: ["dev", "demo"],
  dependsOn: ["ana-wallets", "ana-categories", "ana-agreements", "ana-credit-cards"],
  async run(ctx) {
    const { prisma } = ctx;
    const space = ctx.get(ANA_USER);
    const { nubank, itau } = ctx.get(ANA_WALLETS);
    const { sub: subCategories } = ctx.get(ANA_CATEGORIES);
    const { cartaoUltravioleta, cartaoItau, cartaoInter } = ctx.get(ANA_CREDIT_CARDS);

    // =========================================================================
    // 7. PARCELAMENTOS (obrigação com Agreement finito; sem FK no Entry)
    //    Parcela = ACCRUAL (INSTALLMENT -v / CATEGORY +v). Em fatura, a dívida da parcela passa ao cartão
    //    por um TRANSFER (INSTALLMENT +v / CREDIT -v); no mês a mês a quitação é um SETTLEMENT de carteira.
    // =========================================================================

    // 1. Em fatura · ACTIVE (sem parcelas pagas ainda) — Nubank Ultravioleta (fecha dia 3, vence dia 10)
    await createInstallment(prisma, space, {
      name: "Notebook Dell XPS (4x na fatura)",
      categoryId: subCategories.comprasHobbies.id,
      firstDueDate: "2026-12-10",
      amounts: [25000, 25000, 25000, 25000],
      cardId: cartaoUltravioleta.id,
    });

    // 2. Em fatura · ACTIVE (4/6 pagas + resto de centavos na última parcela) — Inter (fecha dia 5, vence dia 12)
    await createInstallment(prisma, space, {
      name: "iPhone 16 Pro 256GB",
      categoryId: subCategories.comprasHobbies.id,
      firstDueDate: "2026-09-02",
      amounts: [83333, 83333, 83333, 83333, 83333, 83335],
      cardId: cartaoInter.id,
    });

    // 3. Em fatura · PAID (3/3 quitadas) — Inter (fecha dia 5, vence dia 12)
    await createInstallment(prisma, space, {
      name: "Passagens Aéreas Lisboa",
      categoryId: subCategories.viagensPassagens.id,
      firstDueDate: "2026-06-02",
      amounts: [120000, 120000, 120000],
      cardId: cartaoInter.id,
    });

    // Quitações das faturas do Inter (Jun–Ago: Passagens; Set–Dez: iPhone)
    const interSettlements: Array<{ label: string; amount: number; dueDate: string; competanceDate: string }> = [
      { label: "Junho", amount: 120000, dueDate: "2026-06-12T10:00:00Z", competanceDate: "2026-06-05T00:00:00Z" },
      { label: "Julho", amount: 120000, dueDate: "2026-07-12T10:00:00Z", competanceDate: "2026-07-05T00:00:00Z" },
      { label: "Agosto", amount: 120000, dueDate: "2026-08-12T10:00:00Z", competanceDate: "2026-08-05T00:00:00Z" },
      { label: "Setembro", amount: 83333, dueDate: "2026-09-12T10:00:00Z", competanceDate: "2026-09-05T00:00:00Z" },
      { label: "Outubro", amount: 83333, dueDate: "2026-10-12T10:00:00Z", competanceDate: "2026-10-05T00:00:00Z" },
      { label: "Novembro", amount: 83333, dueDate: "2026-11-12T10:00:00Z", competanceDate: "2026-11-05T00:00:00Z" },
      { label: "Dezembro", amount: 83333, dueDate: "2026-12-12T10:00:00Z", competanceDate: "2026-12-05T00:00:00Z" },
    ];
    for (const s of interSettlements) {
      await createSettlement(prisma, {
        walletBalanceId: itau.id,
        commitmentBalanceId: cartaoInter.id,
        description: `Pagamento de Fatura Inter Mastercard Black (${s.label})`,
        amount: s.amount,
        dueDate: s.dueDate,
        competanceDate: s.competanceDate,
      });
    }

    // 4. Em fatura · OVERDUE (faturas de Out/Nov fechadas e vencidas sem pagamento) — Itaú (fecha dia 20, vence dia 28)
    await createInstallment(prisma, space, {
      name: "Geladeira Brastemp Inverse",
      categoryId: subCategories.comprasHobbies.id,
      firstDueDate: "2026-10-15",
      amounts: [45000, 45000, 45000, 45000, 45000, 45000, 45000, 45000, 45000, 45000],
      cardId: cartaoItau.id,
    });

    // 5. Mês a mês · ACTIVE (1/3 paga pela carteira Nubank)
    await createInstallment(prisma, space, {
      name: "Curso de Inglês (3x mês a mês)",
      categoryId: subCategories.cursosIdiomas.id,
      firstDueDate: "2026-11-20",
      amounts: [40000, 40000, 40000],
      settlementWalletId: nubank.id,
      paidIndices: [0],
    });

    // 6. Mês a mês · OVERDUE (1/4 paga, 2ª e 3ª vencidas em aberto)
    await createInstallment(prisma, space, {
      name: "Tratamento Odontológico",
      categoryId: subCategories.planoSaude.id,
      firstDueDate: "2026-10-10",
      amounts: [35000, 35000, 35000, 35000],
      settlementWalletId: nubank.id,
      paidIndices: [0],
    });

    // 7. Mês a mês · PAID (3/3 quitadas pela carteira Itaú)
    await createInstallment(prisma, space, {
      name: "Consultoria de Carreira",
      categoryId: subCategories.livrosTecnicos.id,
      firstDueDate: "2026-07-15",
      amounts: [50000, 50000, 50000],
      settlementWalletId: itau.id,
      paidIndices: [0, 1, 2],
    });

    // 8. Mês a mês · PAID + Arquivado (para exercitar listagem de arquivados)
    await createInstallment(prisma, space, {
      name: "Monitor Ultrawide LG",
      categoryId: subCategories.comprasHobbies.id,
      firstDueDate: "2026-05-10",
      amounts: [90000, 90000],
      settlementWalletId: itau.id,
      paidIndices: [0, 1],
      isArchived: true,
    });

    // 9. Em fatura com troca de cartão (duas versões da regra de baixa): Ultravioleta, depois Itaú
    await createInstallment(prisma, space, {
      name: "Sofá Retrátil (troca de cartão)",
      categoryId: subCategories.comprasHobbies.id,
      firstDueDate: "2027-01-08",
      amounts: [30000, 30000, 30000, 30000],
      cardId: cartaoUltravioleta.id,
      cardChange: { fromIndex: 2, cardId: cartaoItau.id },
    });

    // 10. Recorrência com cartão padrão: só a regra; o fato de cada ciclo nasce quando ele acontece
    const { contratoInternet } = ctx.get(ANA_AGREEMENTS);
    await prisma.settlementRule.create({
      data: {
        agreementId: contratoInternet.id,
        destinationBalanceId: cartaoUltravioleta.id,
        mode: SettlementMode.AUTO,
        effectiveFrom: new Date("2025-06-01T00:00:00Z"),
      },
    });

    // 11. Volume para a listagem passar de uma página (mês a mês, ainda por vencer)
    for (const [index, name] of ["Bicicleta", "Poltrona", "Fone de Ouvido", "Máquina de Café"].entries()) {
      await createInstallment(prisma, space, {
        name,
        categoryId: subCategories.comprasHobbies.id,
        firstDueDate: `2027-0${index + 2}-05`,
        amounts: [15000, 15000, 15000],
      });
    }
  },
};
