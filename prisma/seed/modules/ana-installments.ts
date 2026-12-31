import { createInstallment } from "../factories/installment.factory";
import { ANA_CATEGORIES, ANA_CREDIT_CARDS, ANA_USER, ANA_WALLETS } from "../keys";
import type { SeedModule } from "../types";

export const anaInstallmentsModule: SeedModule = {
  name: "ana-installments",
  profiles: ["dev", "demo"],
  dependsOn: ["ana-wallets", "ana-categories", "ana-credit-cards"],
  async run(ctx) {
    const { prisma } = ctx;
    const { inMonth, isPast } = ctx.timeline;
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
      firstDueDate: inMonth(0, 10),
      amounts: [25000, 25000, 25000, 25000],
      cardId: cartaoUltravioleta.id,
    });

    // 2. Em fatura · ACTIVE (faturas vencidas pagas + resto de centavos na última parcela) — Inter (fecha dia 5, vence dia 12)
    await createInstallment(prisma, space, {
      name: "iPhone 16 Pro 256GB",
      categoryId: subCategories.comprasHobbies.id,
      firstDueDate: inMonth(-3, 2),
      amounts: [83333, 83333, 83333, 83333, 83333, 83335],
      cardId: cartaoInter.id,
    });

    // 3. Em fatura · PAID (3/3 quitadas) — Inter (fecha dia 5, vence dia 12)
    await createInstallment(prisma, space, {
      name: "Passagens Aéreas Lisboa",
      categoryId: subCategories.viagensPassagens.id,
      firstDueDate: inMonth(-6, 2),
      amounts: [120000, 120000, 120000],
      cardId: cartaoInter.id,
    });

    // 4. Em fatura · OVERDUE (duas últimas faturas fechadas e vencidas sem pagamento) — Itaú (fecha dia 20, vence dia 28)
    await createInstallment(prisma, space, {
      name: "Geladeira Brastemp Inverse",
      categoryId: subCategories.comprasHobbies.id,
      firstDueDate: inMonth(-2, 15),
      amounts: [45000, 45000, 45000, 45000, 45000, 45000, 45000, 45000, 45000, 45000],
      cardId: cartaoItau.id,
    });

    // 5. Mês a mês · ACTIVE (em dia: pagas as que já venceram)
    await createInstallment(prisma, space, {
      name: "Curso de Inglês (3x mês a mês)",
      categoryId: subCategories.cursosIdiomas.id,
      firstDueDate: inMonth(-1, 20),
      amounts: [40000, 40000, 40000],
      settlementWalletId: nubank.id,
      suggestedWalletId: nubank.id,
      paidIndices: [0, 1].filter((index) => isPast(inMonth(index - 1, 20))),
    });

    // 6. Mês a mês · OVERDUE (1/4 paga, 2ª e 3ª vencidas em aberto)
    await createInstallment(prisma, space, {
      name: "Tratamento Odontológico",
      categoryId: subCategories.planoSaude.id,
      firstDueDate: inMonth(-2, 10),
      amounts: [35000, 35000, 35000, 35000],
      settlementWalletId: nubank.id,
      paidIndices: [0],
    });

    // 7. Mês a mês · PAID (3/3 quitadas pela carteira Itaú)
    await createInstallment(prisma, space, {
      name: "Consultoria de Carreira",
      categoryId: subCategories.livrosTecnicos.id,
      firstDueDate: inMonth(-5, 15),
      amounts: [50000, 50000, 50000],
      settlementWalletId: itau.id,
      paidIndices: [0, 1, 2],
    });

    // 8. Mês a mês · PAID + Arquivado (para exercitar listagem de arquivados)
    await createInstallment(prisma, space, {
      name: "Monitor Ultrawide LG",
      categoryId: subCategories.comprasHobbies.id,
      firstDueDate: inMonth(-7, 10),
      amounts: [90000, 90000],
      settlementWalletId: itau.id,
      paidIndices: [0, 1],
      isArchived: true,
    });

    // 9. Em fatura com troca de cartão (duas versões da regra de baixa): Ultravioleta, depois Itaú
    await createInstallment(prisma, space, {
      name: "Sofá Retrátil (troca de cartão)",
      categoryId: subCategories.comprasHobbies.id,
      firstDueDate: inMonth(1, 8),
      amounts: [30000, 30000, 30000, 30000],
      cardId: cartaoUltravioleta.id,
      cardChange: { fromIndex: 2, cardId: cartaoItau.id },
    });

    // 10. Volume para a listagem passar de uma página (mês a mês, ainda por vencer)
    for (const [index, name] of ["Bicicleta", "Poltrona", "Fone de Ouvido", "Máquina de Café"].entries()) {
      await createInstallment(prisma, space, {
        name,
        categoryId: subCategories.comprasHobbies.id,
        firstDueDate: inMonth(index + 2, 5),
        amounts: [15000, 15000, 15000],
      });
    }
  },
};
